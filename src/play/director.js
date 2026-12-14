// The director: turns a film script (plain data) into pictures.
//
//   film = { id, title, scenes: [ scene, ... ] }
//   scene = {
//     place: 'seabed-garden',            a place from tools/paper/sets
//     duration: 12,                      seconds
//     title: { text, sub, at: [t0, t1] } optional title card over the picture
//     grade: { color, alpha }            optional colour wash over the whole scene (night, dusk)
//     fade: false                        do not fade to paper at the ends of this scene
//     camera: [[t, target, zoom], ...]   target: a mark name, [x, y], or '@name' to follow a cast member
//     cast: { name: { actor: 'mermaid', at: mark | [x, y], scale, mood: { eyes, mouth }, hidden,
//                     rig: { outfit: 'robe' },         options for the character's rig() (outfit, colour variant)
//                     move: 'glide',                   how it travels, if not the skeleton's usual way: glide | hop
//                     layer: 'inFire',                 which of the place's cast layers it stands in (see the place file)
//                     rides: 'swallow',                sits on another cast member (at the `seat` its rig gives) and goes where it goes
//                     reflect: { y: 1500, as: 'swan', alpha: 0.55, from: 3 } } },
//                        a reflection in water whose surface is at world height y. `as` shows another character
//                        in the water instead (the duckling looks down and sees a swan); `from` is when it fades in
//     items: { sleigh: { hidden: true } }              how this scene starts the place's named items
//     beats: [ ... ]                     what happens, in any order
//   }
//   beats (t in seconds from the start of the scene; `for` is how long it lasts)
//     { t, who, do: 'go', to: mark | [x, y], dur, how: 'fly', arc, scale }   move there (swim / walk / glide by skeleton)
//     { t, who, do: 'act', name, for }     wave waveBack cheer point pointBack reach hold nod shake jump surprise sad laugh shiver cast
//     { t, who, do: 'look', at: name | mark | [dx, dy], for }
//     { t, who, do: 'mood', mouth, eyes, brows, for }      eyes: open | shut | half ...; brows: -12 (worried) .. 12 (raised)
//     { t, who, do: 'show', group, value }                 switch a prop on the rig (value null hides it)
//     { t, who, do: 'swap', rig: { outfit: 'undies' } }    from now on draw another version of the same character
//     { t, who, do: 'glow', part, to: 0..1, dur }          fade one part of the rig in or out (a halo, a flame)
//     { t, who, do: 'appear' | 'vanish', dur }
//     { t, who, say: '...' , for }   { t, caption: '...', for }       words at the bottom of the picture
//     { t, do: 'flash', for }  { t, do: 'shake', for, amp }  { t, do: 'sparkle' | 'bubbles', at, for, color }
//        sparkle also takes: count; size (1 = normal, 2 = twice as big and as wide); offset: [dx, dy] from `at`
//        (with a cast member as `at` they come from the middle of its body, about where hands held in front are);
//        steady: true keeps the sparkles coming for the whole `for` (light held in the hands) instead of one burst;
//        halo: radius of a soft glow of the same colour behind them
//     { t, item: 'sleigh', do: 'move', to: mark | [x, y], dur }   { t, item, do: 'hide' | 'show', dur }   things that belong to the place
// Everything is computed from the time alone, so a film can be scrubbed, replayed and rendered exactly.
import { Puppet, StageSet, viewMatrix, clamp01, ease, span, rnd } from './stage2d.js';
import { loadRig, loadSet, ELEMENTS } from './registry.js';

const SCALE = 0.64;      // a 900-unit drawing stands about 570 world units tall
const FADE = 0.4;        // seconds of paper between scenes
const PAPER = '#f3ead6';
const lerp = (a, b, u) => a + (b - a) * u;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// rises over `edge` seconds, holds, falls over `edge` seconds
const envelope = (t, t0, dur, edge = 0.28) => ease(Math.min(span(t, t0, t0 + edge), 1 - span(t, t0 + dur - edge, t0 + dur)));

// ---- gestures: arm and head targets, wobbles, hops and the face that goes with them ----
const GESTURES = {
  wave: { set: { upperFront: -104, foreFront: -46 }, osc: { foreFront: [22, 9] } },
  waveBack: { set: { upperBack: 104, foreBack: 46 }, osc: { foreBack: [22, 9] } },
  cheer: { set: { upperFront: -112, foreFront: -14, upperBack: 112, foreBack: 14 }, hop: [26, 7], mood: { mouth: 'grin' } },
  point: { set: { upperFront: -80, foreFront: -6 } },
  pointBack: { set: { upperBack: 80, foreBack: 6 } },
  reach: { set: { upperFront: -70, foreFront: -12, upperBack: 58, foreBack: 10 } },
  hold: { set: { upperFront: -12, foreFront: 112, upperBack: 12, foreBack: -112 }, top: ['upperBack', 'foreBack'] },
  hug: { set: { upperFront: -34, foreFront: 96, upperBack: 34, foreBack: -96 }, top: ['upperBack', 'foreBack'] },
  clap: { set: { upperFront: -30, foreFront: 100, upperBack: 30, foreBack: -100 }, osc: { foreFront: [9, 16], foreBack: [-9, 16] }, top: ['upperBack', 'foreBack'], mood: { mouth: 'grin' } },
  nod: { osc: { head: [9, 7] } },
  shake: { osc: { head: [11, 11] } },
  jump: { set: { upperFront: -60, upperBack: 60 }, leap: 70 },
  surprise: { set: { upperFront: -48, foreFront: -30, upperBack: 48, foreBack: 30 }, leap: 18, mood: { mouth: 'o', brows: 11 } },
  sad: { add: { head: 9 }, mood: { mouth: 'frown', brows: -11 } },
  laugh: { osc: { head: [4, 12] }, hop: [8, 12], mood: { mouth: 'grin' } },
  shiver: { osc: { root: [2.2, 34] }, mood: { mouth: 'frown' } },
  cast: { set: { upperFront: -128, foreFront: -24, upperBack: 128, foreBack: 24 }, osc: { foreFront: [8, 6], foreBack: [8, 6] } },
  // seated: knees out to the sides, shins hanging, the body a little lower (a front-on paper figure cannot fold forward)
  sit: { set: { thighFront: -64, shinFront: 64, thighBack: 64, shinBack: -64 }, drop: 46 },
};

const skeletonOf = (rig) => {
  const has = (id) => rig.parts.some((p) => p.id === id);
  return has('tail1') ? 'fishtail' : has('tentacle1') ? 'tentacle' : has('wingFront') ? 'bird' : has('thighFront') ? 'human' : 'plain';
};

let scratch = null;

function compileScene(scene, set, puppets, first = false) {
  const def = set.def, marks = def.marks ?? {};
  const centre = [def.size[0] / 2, def.size[1] * 0.72];
  const point = (p) => {
    if (Array.isArray(p)) return p;
    if (typeof p === 'string' && marks[p]) return marks[p];
    if (p != null) console.warn(`place "${def.name}" has no mark "${p}"`);
    return centre;
  };
  const beats = [...(scene.beats ?? [])].sort((a, b) => a.t - b.t);
  const actors = Object.entries(scene.cast ?? {}).map(([name, c], index) => {
    const puppet = puppets.get(rigKey(c.actor, c.rig));
    const mine = beats.filter((b) => b.who === name);
    const moves = mine.filter((b) => b.do === 'go').map((b) => ({ t: b.t, dur: b.dur ?? 2, to: point(b.to), how: b.how, arc: b.arc ?? 0, scale: b.scale }));
    const start = point(c.at), scale0 = c.scale ?? SCALE;
    // where is it, and how big, at time t
    const place = (t) => {
      let p = start, s = scale0, flying = false, dir = 0;
      for (const m of moves) {
        if (t > m.t && Math.abs(m.to[0] - p[0]) > 20) dir = Math.sign(m.to[0] - p[0]);
        if (t >= m.t + m.dur) { p = m.to; s = m.scale ?? s; continue; }
        if (t > m.t) { const u = ease((t - m.t) / m.dur); flying = m.how === 'fly'; return { x: lerp(p[0], m.to[0], u), y: lerp(p[1], m.to[1], u) - Math.sin(Math.PI * u) * m.arc, s: lerp(s, m.scale ?? s, u), flying, dir }; }
        break;
      }
      return { x: p[0], y: p[1], s, flying, dir };
    };
    const swaps = mine.filter((b) => b.do === 'swap').map((b) => ({ t: b.t, puppet: puppets.get(rigKey(c.actor, b.rig)) }));
    const mirror = c.reflect?.as ? puppets.get(rigKey(c.reflect.as, c.reflect.rig)) : null;
    return { name, c, puppet, swaps, mirror, kind: skeletonOf(puppet.rig), seed: index * 1.7 + 0.4, mine, place,
      feet: (puppet.rig.feet ?? [300, 890])[1] - puppet.rootPivot[1] };
  });
  const byName = new Map(actors.map((a) => [a.name, a]));

  // where a cast member is: its own path, or the seat of whoever it rides
  function whereabouts(a, t) {
    const mount = a.c.rides ? byName.get(a.c.rides) : null;
    if (!mount) return a.place(t);
    const mp = poseOf(mount, t), seat = mount.puppet.rig.seat ?? [300, 450], root = mount.puppet.rootPivot;
    return { x: mp.x + (seat[0] - root[0]) * mp.scale * (mp.flip ? -1 : 1), y: mp.y + (seat[1] - root[1]) * mp.scale + (a.c.seatDrop ?? 60) * (a.c.scale ?? SCALE), s: a.c.scale ?? SCALE, flying: false, dir: 0, riding: true };
  }

  function poseOf(a, t) {
    const P = whereabouts(a, t), Q = whereabouts(a, t - 0.05);
    const vx = (P.x - Q.x) / 0.05, vy = (P.y - Q.y) / 0.05, speed = Math.hypot(vx, vy);
    const ang = {}, add = (k, v) => { ang[k] = (ang[k] ?? 0) + v; };
    let rot = 0, dy = 0;
    const s = a.seed;
    // every body breathes a little
    add('head', Math.sin(t * 0.9 + s) * 1.5);
    add('hairBack', Math.sin(t * 1.1 + s) * 2 - clamp(vx * 0.02, -14, 14));
    if (a.kind === 'fishtail') {
      const A = clamp01(0.3 + speed / 320), ph = t * 5.4 + s, lean = clamp(vx * 0.17, -62, 62);
      add('tail1', Math.sin(ph) * 10 * A); add('tail2', 8 + Math.sin(ph - 0.9) * 22 * A); add('fin', 6 + Math.sin(ph - 1.8) * 27 * A);
      rot = lean + Math.sin(ph + 1) * 2.5 * A; add('head', -lean * 0.42);
      const arms = 44 - 36 * clamp01(speed / 240);
      add('upperFront', -arms - Math.sin(ph + 0.4) * 7 * A); add('foreFront', -arms * 0.45);
      add('upperBack', arms + Math.sin(ph + 0.4) * 7 * A); add('foreBack', arms * 0.45);
      dy = Math.sin(t * 1.3 + s) * 9;
    } else if (a.kind === 'tentacle') {
      const m = clamp01(speed / 200);
      for (let n = 1; n <= 8; n++) { add(`tentacle${n}`, Math.sin(t * 1.8 + n * 1.1 + s) * (6 + 10 * m)); add(`tentacle${n}b`, Math.sin(t * 1.8 + n * 1.1 - 0.9 + s) * (9 + 12 * m)); }
      rot = clamp(vx * 0.04, -10, 10); dy = Math.sin(t * 1.2 + s) * 8;
      add('upperFront', -8 + Math.sin(t * 1.3 + s) * 3); add('upperBack', 8 - Math.sin(t * 1.3 + s) * 3);
    } else if (a.kind === 'bird') {
      const m = clamp01(speed / 120), ph = t * 10 + s;
      if (P.flying) {
        const flap = Math.sin(t * 13 + s) * 0.5 + 0.5;
        // a rig may say how its wings beat: flap: [down, up] in degrees, the same for both wings (a bird drawn in profile)
        const beat = a.puppet.rig.flap;
        if (beat) { const w = beat[0] + (beat[1] - beat[0]) * flap; add('wingFront', w); add('wingBack', w * 0.85 + 6); }
        else { add('wingFront', -18 - flap * 74); add('wingBack', 18 + flap * 74); }
        add('legFront', 24); add('legBack', -24);
        rot = clamp(vx * 0.03, -14, 14); dy = Math.sin(t * 13 + s) * 6;
      } else {
        add('legFront', Math.sin(ph) * 26 * m); add('legBack', -Math.sin(ph) * 26 * m);
        add('wingFront', Math.sin(t * 2.2 + s) * 3); add('wingBack', -Math.sin(t * 2.2 + s) * 3);
        rot = Math.sin(ph) * 5 * m; dy = -Math.abs(Math.sin(ph)) * 5 * m;
      }
      add('tailFeathers', Math.sin(t * 2 + s) * 4); add('neck1', Math.sin(t * 0.8 + s) * 2); add('neck2', Math.sin(t * 0.8 + s + 0.6) * 2);
    } else if (a.c.move === 'glide') {
      const m = clamp01(speed / 120);
      rot = clamp(vx * 0.02, -5, 5); dy = Math.sin(t * 1.6 + s) * 2 - m * 4;
    } else if (a.c.move === 'hop' || (a.kind === 'human' && !a.puppet.byId.has('thighBack'))) {
      // one leg: little hops
      const m = clamp01(speed / 100), ph = t * 8 + s;
      dy = -Math.abs(Math.sin(ph)) * 26 * m + Math.sin(t * 1.6 + s) * 1.5; rot = Math.sin(ph) * 4 * m;
      add('thighFront', Math.sin(ph * 2) * 6 * m); add('upperFront', -3 + Math.sin(ph) * 8 * m); add('upperBack', 3 + Math.sin(ph) * 8 * m);
    } else {
      const m = clamp01(speed / 120), ph = t * 9 + s;
      add('thighFront', Math.sin(ph) * 24 * m); add('shinFront', Math.max(0, Math.sin(ph - 1.2)) * 32 * m);
      add('thighBack', -Math.sin(ph) * 24 * m); add('shinBack', Math.max(0, -Math.sin(ph - 1.2)) * 32 * m);
      add('upperFront', -3 + Math.sin(ph) * 12 * m + Math.sin(t * 1.4 + s) * 1.5); add('upperBack', 3 + Math.sin(ph) * 12 * m - Math.sin(t * 1.4 + s) * 1.5);
      rot = Math.sin(ph) * 2.5 * m; dy = -Math.abs(Math.sin(ph)) * 7 * m + Math.sin(t * 1.6 + s) * 1.5;
    }

    // the face: a base mood, then mood beats, then whatever a gesture brings with it
    const show = { eyes: 'open', mouth: 'smile', ...(a.puppet.rig.defaults ?? {}), ...(a.c.mood ?? {}) };
    const top = [], alphas = {};
    let brows = a.c.mood?.brows ?? 0, look = [0, 0.08];
    for (const b of a.mine) {
      if (b.t > t) break;
      const live = b.for == null || t < b.t + b.for;
      if (b.do === 'mood' && live) { if (b.mouth) show.mouth = b.mouth; if (b.eyes) show.eyes = b.eyes; if (b.brows != null) brows = b.brows; }
      if (b.do === 'show') show[b.group] = b.value;
      if (b.do === 'look' && live) {
        if (Array.isArray(b.at)) look = b.at;
        else {
          const other = byName.get(b.at), q = other ? other.place(t) : null, m = q ? [q.x, q.y - 300 * q.s] : point(b.at);
          const dx = m[0] - P.x, dyy = m[1] - (P.y - 300 * P.s), d = Math.hypot(dx, dyy) || 1;
          look = [clamp((dx / d) * 0.95, -1, 1), clamp((dyy / d) * 0.95, -1, 1)];
        }
      }
      if (b.do === 'act' && t < b.t + (b.for ?? 1.5)) {
        const g = GESTURES[b.name]; if (!g) continue;
        const dur = b.for ?? 1.5, e = envelope(t, b.t, dur), u = (t - b.t) / dur;
        for (const [k, v] of Object.entries(g.set ?? {})) ang[k] = lerp(ang[k] ?? 0, v, e);
        for (const [k, v] of Object.entries(g.add ?? {})) add(k, v * e);
        for (const [k, [amp, w]] of Object.entries(g.osc ?? {})) { if (k === 'root') rot += Math.sin(t * w) * amp * e; else add(k, Math.sin((t - b.t) * w) * amp * e); }
        if (g.hop) dy -= Math.abs(Math.sin((t - b.t) * g.hop[1])) * g.hop[0] * e;
        if (g.leap) dy -= Math.sin(Math.PI * clamp01(u * 1.6)) * g.leap;
        if (g.drop) dy += g.drop * e * P.s / SCALE;
        if (g.mood && e > 0.3) { if (g.mood.mouth) show.mouth = g.mood.mouth; if (g.mood.brows != null) brows = g.mood.brows; }
        if (g.top && e > 0.15) top.push(...g.top);
      }
      if (b.do === 'glow') alphas[b.part] = lerp(alphas[b.part] ?? (b.from ?? 1 - b.to), b.to, ease(span(t, b.t, b.t + (b.dur ?? 0.8))));
    }
    if (brows) { add('browL', -brows); add('browR', brows); }
    // blink, unless the eyes are already doing something
    if (show.eyes === 'open') { const period = 3.1 + rnd(a.seed, 3) * 2.2, u = (t + a.seed * 2.3) % period; if (u < 0.12 || (rnd(Math.floor((t + a.seed * 2.3) / period), 5) < 0.25 && u > 0.3 && u < 0.42)) show.eyes = 'shut'; }
    // faded in or out
    let alpha = a.c.hidden ? 0 : 1;
    for (const b of a.mine) { if (b.t > t) break; if (b.do === 'appear') alpha = ease(span(t, b.t, b.t + (b.dur ?? 0.6))); if (b.do === 'vanish') alpha = 1 - ease(span(t, b.t, b.t + (b.dur ?? 0.6))); }
    let puppet = a.puppet;
    for (const sw of a.swaps) if (t >= sw.t) puppet = sw.puppet;
    // a character drawn in profile turns round to face the way it is going
    const faces = puppet.rig.faces === 'right' ? 1 : puppet.rig.faces === 'left' ? -1 : 0;
    const flip = a.c.flip ?? (faces !== 0 && P.dir !== 0 && P.dir !== faces);
    if (P.riding) { for (const k of ['thighFront', 'thighBack']) ang[k] = k === 'thighFront' ? -58 : 58; ang.shinFront = 58; ang.shinBack = -58; rot = 0; dy = 0; }
    const order = P.riding ? (byName.get(a.c.rides)?.place(t).y ?? P.y) + 1 : P.y;
    return { x: P.x, y: P.y - a.feet * P.s + dy, scale: P.s, rot, flip, angles: ang, look, show, top, alphas, alpha, puppet, footY: order, headAt: [P.x, P.y - 320 * P.s] };
  }

  // the place's own named things: where each is, and whether it shows, at time t
  const itemStart = new Map();
  for (const L of def.layers) for (const it of L.items ?? []) if (it.id && !itemStart.has(it.id)) itemStart.set(it.id, [it.x, it.y]);
  function itemsAt(t) {
    const over = {};
    for (const [id, o] of Object.entries(scene.items ?? {})) over[id] = { ...o };
    for (const b of beats) {
      if (!b.item || b.t > t) continue;
      const o = (over[b.item] ??= {}), home = itemStart.get(b.item) ?? [0, 0];
      if (b.do === 'move') { const to = point(b.to), u = ease(span(t, b.t, b.t + (b.dur ?? 2))), fx = o.x ?? home[0], fy = o.y ?? home[1]; o.x = lerp(fx, to[0], u); o.y = lerp(fy, to[1], u); }
      if (b.do === 'hide') { const u = ease(span(t, b.t, b.t + (b.dur ?? 0.01))); o.alpha = 1 - u; o.hidden = u >= 1; }
      if (b.do === 'show') { o.hidden = false; o.alpha = ease(span(t, b.t, b.t + (b.dur ?? 0.01))); }
    }
    return over;
  }

  const camKeys = (scene.camera?.length ? scene.camera : [[0, 'centre', Math.max(1920 / def.size[0], 1080 / def.size[1])]]).map(([t, target, zoom]) => ({ t, target, zoom: zoom ?? 1 }));
  function cameraAt(t, canvas) {
    const resolve = (target) => {
      if (typeof target === 'string' && target[0] === '@') { const a = byName.get(target.slice(1)); if (a) { const p = a.place(t); return [p.x, p.y - 230 * (p.s / SCALE)]; } }
      return point(target);
    };
    let i = camKeys.findIndex((k) => k.t > t);
    const A = camKeys[i < 0 ? camKeys.length - 1 : Math.max(0, i - 1)], B = i < 0 ? A : camKeys[i];
    const u = A === B ? 0 : ease(span(t, A.t, B.t)), pa = resolve(A.target), pb = resolve(B.target);
    const cam = { x: lerp(pa[0], pb[0], u), y: lerp(pa[1], pb[1], u), zoom: lerp(A.zoom, B.zoom, u) };
    for (const b of beats) if (b.do === 'shake' && t >= b.t && t < b.t + (b.for ?? 0.6)) { const e = envelope(t, b.t, b.for ?? 0.6, 0.1), amp = b.amp ?? 16; cam.x += Math.sin(t * 61) * amp * e; cam.y += Math.sin(t * 47 + 1) * amp * e; }
    // stay inside the place
    const spanX = (canvas.width >= canvas.height ? 1920 : 1080) / cam.zoom, spanY = (spanX * canvas.height) / canvas.width;
    cam.x = def.size[0] > spanX ? clamp(cam.x, spanX / 2, def.size[0] - spanX / 2) : def.size[0] / 2;
    cam.y = def.size[1] > spanY ? clamp(cam.y, spanY / 2, def.size[1] - spanY / 2) : def.size[1] / 2;
    return cam;
  }

  function render(g, canvas, t) {
    const cam = cameraAt(t, canvas);
    const allPosed = actors.map((a) => ({ a, p: poseOf(a, t) })).filter((x) => x.p.alpha > 0.01).sort((m, n) => (m.a.c.z ?? m.p.footY) - (n.a.c.z ?? n.p.footY));
    set.draw(g, canvas, cam, t, (V, layerName) => {
      const posed = allPosed.filter((x) => (x.a.c.layer ?? undefined) === layerName);
      // reflections lie under the cast: the same pose upside down below the waterline, a little wavy
      for (const { a, p } of posed) {
        const r = a.c.reflect; if (!r) continue;
        const k = ease(span(t, r.from ?? 0, (r.from ?? 0) + 0.9)) * (r.alpha ?? 0.5) * p.alpha; if (k < 0.01) continue;
        const mirror = a.mirror ?? p.puppet;
        // drawn whole on a spare canvas first, so overlapping parts do not show through each other
        if (!scratch || scratch.width !== canvas.width || scratch.height !== canvas.height) { scratch = document.createElement('canvas'); scratch.width = canvas.width; scratch.height = canvas.height; }
        const sg = scratch.getContext('2d');
        sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, scratch.width, scratch.height);
        sg.save(); sg.setTransform(V); sg.beginPath(); sg.rect(-1e5, r.y, 2e5, 1e5); sg.clip();
        mirror.draw(sg, V, { ...p, y: 2 * r.y - p.y + (r.dy ?? 0), x: p.x + Math.sin(t * 1.7) * 5, rot: -p.rot, flipY: true, alphas: {} });
        sg.restore();
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = k; g.drawImage(scratch, 0, 0); g.globalAlpha = 1;
      }
      for (const { p } of posed) { g.globalAlpha = p.alpha; p.puppet.draw(g, V, p); }
      g.globalAlpha = 1;
      if (layerName) return;
      // little effects that live in the world
      g.setTransform(V);
      for (const b of beats) {
        if ((b.do !== 'sparkle' && b.do !== 'bubbles') || t < b.t || t > b.t + (b.for ?? 1.5)) continue;
        const who = byName.get(b.at), dur = b.for ?? 1.5, S = b.size ?? 1, off = b.offset ?? [0, 0];
        const at0 = who ? poseOf(who, t).headAt : point(b.at), at = [at0[0] + off[0], at0[1] + off[1]];
        // a soft glow behind the sparkles (halo: its radius in world units), fading in and out with the beat
        if (b.halo) { const e = envelope(t, b.t, dur, Math.min(0.6, dur / 4)), gr = g.createRadialGradient(at[0], at[1], 0, at[0], at[1], b.halo);
          gr.addColorStop(0, b.color ?? '#ffe9a8'); gr.addColorStop(1, 'rgba(255,233,168,0)'); g.globalAlpha = 0.55 * e; g.fillStyle = gr; g.beginPath(); g.arc(at[0], at[1], b.halo, 0, 7); g.fill(); }
        for (let i = 0; i < (b.count ?? 16); i++) {
          // steady: every sparkle keeps coming back for the whole beat (light held in the hands); otherwise one burst
          const u = b.steady ? ((t - b.t) / 1.6 + rnd(i, 3)) % 1 : clamp01((t - b.t) / dur - rnd(i, 3) * 0.35) / 0.65; if (u <= 0 || u >= 1) continue;
          const a0 = rnd(i, 1) * Math.PI * 2 + (b.steady ? Math.floor((t - b.t) / 1.6 + rnd(i, 3)) * 2.4 : 0), r = (b.do === 'sparkle' ? (b.steady ? 20 + u * 90 : 40 + u * 150) * S : 30 + rnd(i, 2) * 90), x = at[0] + Math.cos(a0) * r * (b.do === 'sparkle' ? 1 : 0.6), y = at[1] + (b.do === 'sparkle' ? Math.sin(a0) * r : -u * 260);
          g.globalAlpha = (b.steady ? Math.sin(Math.PI * u) * envelope(t, b.t, dur, 0.4) : 1 - u) * 0.95;
          if (b.do === 'sparkle') { const k = (10 + rnd(i, 4) * 12) * (1 - u * 0.5) * S; g.fillStyle = b.color ?? '#ffe9a8'; g.beginPath(); for (let j = 0; j < 8; j++) { const aa = (j * Math.PI) / 4, rr = j % 2 ? k * 0.32 : k; g.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); } g.closePath(); g.fill(); }
          else { g.fillStyle = 'rgba(255,255,255,0.3)'; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y, 6 + rnd(i, 4) * 9, 0, 7); g.fill(); g.stroke(); }
        }
        g.globalAlpha = 1;
      }
    }, itemsAt(t));
    // ---- over the picture ----
    g.setTransform(1, 0, 0, 1, 0, 0);
    const W = canvas.width, H = canvas.height, k = Math.min(W, H * 16 / 9) / 1920;
    if (scene.grade) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = scene.grade.alpha ?? 0.3; g.fillStyle = scene.grade.color ?? '#33406e'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    for (const b of beats) if (b.do === 'flash' && t >= b.t && t < b.t + (b.for ?? 0.5)) { g.globalAlpha = (1 - (t - b.t) / (b.for ?? 0.5)) * 0.85; g.fillStyle = b.color ?? '#fffdf2'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(20,14,8,0)'); vg.addColorStop(1, 'rgba(20,14,8,0.34)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    const isTall = H > W;
    if (scene.title) {
      const [t0, t1] = scene.title.at ?? [0.5, 3.6], f = Math.min(span(t, t0, t0 + 0.8), 1 - span(t, t1 - 0.8, t1));
      if (f > 0) {
        const ty = H * (isTall ? 0.34 : 0.34);
        const titleSize = Math.round((isTall ? 132 : 114) * k);
        const subSize = Math.round((isTall ? 44 : 36) * k);
        g.globalAlpha = f * 0.52;
        const scrim = g.createRadialGradient(W / 2, ty + 14 * k, 20 * k, W / 2, ty + 14 * k, W * (isTall ? 0.56 : 0.42));
        scrim.addColorStop(0, 'rgba(10,8,14,0.88)');
        scrim.addColorStop(1, 'rgba(10,8,14,0)');
        g.fillStyle = scrim; g.fillRect(0, 0, W, H);
        g.globalAlpha = f; g.textAlign = 'center'; g.fillStyle = '#fffaf0';
        g.strokeStyle = 'rgba(16,12,18,0.85)'; g.lineWidth = Math.max(2, 6 * k); g.lineJoin = 'round';
        g.shadowColor = 'rgba(10,8,16,0.85)'; g.shadowBlur = 24 * k;
        g.font = `700 ${titleSize}px "Noto Serif CJK HK","Noto Sans CJK HK","Songti SC","STSong",serif`;
        g.strokeText(scene.title.text, W / 2, ty); g.fillText(scene.title.text, W / 2, ty);
        if (scene.title.sub) {
          g.lineWidth = Math.max(1.5, 4 * k);
          g.font = `600 ${subSize}px "Noto Sans CJK HK","Noto Serif CJK HK","Songti SC","STSong",sans-serif`;
          g.strokeText(scene.title.sub, W / 2, ty + (isTall ? 78 : 72) * k);
          g.fillText(scene.title.sub, W / 2, ty + (isTall ? 78 : 72) * k);
        }
        g.shadowBlur = 0; g.globalAlpha = 1;
      }
    }
    // words: a strip of paper at the bottom (lifted into the mobile Shorts center safe zone on 9:16)
    const line = [...beats].reverse().find((b) => (b.caption || b.say) && t >= b.t && t < b.t + (b.for ?? Math.max(2.4, (b.caption ?? b.say).length * 0.24)));
    if (line) {
      const text = line.caption ?? line.say, dur = line.for ?? Math.max(2.4, text.length * 0.24), f = envelope(t, line.t, dur, 0.25);
      const fontPx = Math.round((isTall ? 72 : 44) * k);
      g.font = `${isTall ? 700 : 600} ${fontPx}px "Noto Sans CJK HK","Noto Serif CJK HK","Songti SC","STSong",sans-serif`;
      g.textAlign = 'center';
      const maxW = W * (isTall ? 0.78 : 0.8), rows = []; let row = '';
      for (const ch of text) { if (g.measureText(row + ch).width > maxW) { rows.push(row); row = ch; } else row += ch; }
      rows.push(row);
      const lh = (isTall ? 94 : 62) * k;
      const padX = (isTall ? 68 : 80) * k;
      const padY = (isTall ? 38 : 34) * k;
      const bw = Math.max(...rows.map((r) => g.measureText(r).width)) + padX;
      const bh = rows.length * lh + padY;
      const bx = (W - bw) / 2;
      const by = isTall ? Math.round(H * 0.56 - bh / 2) : H - bh - 54 * k;
      g.globalAlpha = f * (isTall ? 0.9 : 0.94);
      g.fillStyle = isTall ? '#17121b' : PAPER;
      g.shadowColor = 'rgba(10,8,14,0.45)'; g.shadowBlur = 22 * k; g.shadowOffsetY = 6 * k;
      g.beginPath(); g.roundRect(bx, by, bw, bh, (isTall ? 24 : 18) * k); g.fill();
      if (isTall) {
        g.shadowBlur = 0; g.shadowOffsetY = 0;
        g.strokeStyle = 'rgba(218,178,102,0.72)'; g.lineWidth = Math.max(2, 3.5 * k);
        g.stroke();
      }
      g.shadowBlur = 0; g.shadowOffsetY = 0; g.globalAlpha = f;
      g.fillStyle = isTall ? '#fff7e6' : '#3b2c22';
      rows.forEach((r, i) => g.fillText(r, W / 2, by + (padY / 2) + lh * (i + 0.72)));
      g.globalAlpha = 1;
    }
    // a breath of paper between scenes
    // (the film opens straight on the picture: no paper before the first scene)
    const fade = scene.fade === false ? 0 : Math.max(first ? 0 : 1 - span(t, 0, FADE), span(t, scene.duration - FADE, scene.duration));
    if (fade > 0) { g.globalAlpha = ease(fade); g.fillStyle = PAPER; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
  return { render, duration: scene.duration };
}

const rigKey = (actor, options) => (options ? `${actor} ${JSON.stringify(options)}` : actor);

export async function buildFilm(film) {
  const puppets = new Map(), sets = new Map();
  const need = async (actor, options) => { const k = rigKey(actor, options); if (!puppets.has(k)) puppets.set(k, await Puppet.load(await loadRig(actor, options))); };
  for (const scene of film.scenes) {
    if (!sets.has(scene.place)) sets.set(scene.place, await StageSet.load(await loadSet(scene.place), ELEMENTS));
    for (const [name, c] of Object.entries(scene.cast ?? {})) {
      await need(c.actor, c.rig);
      if (c.reflect?.as) await need(c.reflect.as, c.reflect.rig);
      for (const b of scene.beats ?? []) if (b.who === name && b.do === 'swap') await need(c.actor, b.rig);
    }
  }
  const scenes = film.scenes.map((s, i) => compileScene(s, sets.get(s.place), puppets, i === 0));
  const starts = []; let total = 0;
  for (const s of scenes) { starts.push(total); total += s.duration; }
  return {
    duration: total,
    scenes: film.scenes.map((s, i) => ({ place: s.place, start: starts[i], duration: s.duration })),
    render(g, canvas, t) {
      let i = starts.findIndex((s0, k) => t < s0 + scenes[k].duration);
      if (i < 0) i = scenes.length - 1;
      scenes[i].render(g, canvas, clamp(t - starts[i], 0, scenes[i].duration));
    },
  };
}
