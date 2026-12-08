// Speaks a film's words using Linux edge-tts (HK Cantonese multi-character neural voices) and lays them on one track.
//   node tools/voice.mjs <film id>   ->  out/<id>-voice.wav, universe/films/<id>.voice.json, and (if `en` is on beats) out/<id>-en.srt
// Captions are read by the narrator; a character's `say` lines use film.voices[who] (preset name, { tag }, or { voice, rate, pitch }).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';

const PRESETS = {
  narrator: { voice: 'zh-HK-HiuGaaiNeural', rate: '+5%', pitch: '+0Hz' },
  female_young: { voice: 'zh-HK-HiuMaanNeural', rate: '+5%', pitch: '+6Hz' },
  female_old_villain: { voice: 'zh-HK-HiuMaanNeural', rate: '-8%', pitch: '-12Hz' },
  male_young: { voice: 'zh-HK-WanLungNeural', rate: '+5%', pitch: '+4Hz' },
  male_old_villain: { voice: 'zh-HK-WanLungNeural', rate: '-10%', pitch: '-14Hz' },
};

function resolveVoice(spec, fallback = PRESETS.narrator) {
  if (!spec) return fallback;
  if (typeof spec === 'string') return PRESETS[spec] ?? fallback;
  if (typeof spec === 'object') {
    const base = spec.tag ? (PRESETS[spec.tag] ?? fallback) : (spec.voice ? fallback : PRESETS.narrator);
    return {
      voice: spec.voice ?? base.voice,
      rate: spec.rate ?? base.rate,
      pitch: spec.pitch ?? base.pitch,
    };
  }
  return fallback;
}

function formatSrtTime(sec) {
  const msTotal = Math.max(0, Math.round(sec * 1000));
  const ms = msTotal % 1000;
  const sTotal = Math.floor(msTotal / 1000);
  const s = sTotal % 60;
  const mTotal = Math.floor(sTotal / 60);
  const m = mTotal % 60;
  const h = Math.floor(mTotal / 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

function measureWav(wav) {
  return Number(
    execFileSync('ffprobe', [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      wav,
    ]).toString().trim()
  );
}

const id = process.argv[2];
if (!id) {
  console.error('usage: node tools/voice.mjs <film id>');
  process.exit(1);
}

const { film } = await import(`../universe/films/${id}.mjs`);
const narratorVoice = resolveVoice(film.voices?.narrator, PRESETS.narrator);
const tmp = `out/voice-${id}`;
const cacheDir = 'out/voice-cache';
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
mkdirSync(cacheDir, { recursive: true });
mkdirSync('out', { recursive: true });

const lines = [];
let start = 0;
film.scenes.forEach((scene, si) => {
  for (const b of scene.beats ?? []) {
    const text = b.caption ?? b.say;
    if (!text) continue;
    const v = b.say ? resolveVoice(film.voices?.[b.who], narratorVoice) : narratorVoice;
    lines.push({
      scene: si,
      t: b.t,
      at: start + b.t + 0.12,
      text,
      en: b.en ?? null,
      voice: v.voice,
      rate: v.rate,
      pitch: v.pitch,
    });
  }
  start += scene.duration;
});

lines.sort((a, b) => a.at - b.at);

lines.forEach((l, i) => {
  const mp3 = `${tmp}/${i}.mp3`;
  const wav = `${tmp}/${i}.wav`;
  const cleanText = l.text.replace(/[“”"]/g, '').trim();
  const key = createHash('sha1').update(`${l.voice}|${l.rate}|${l.pitch}|${cleanText}|trim2`).digest('hex');
  const cached = `${cacheDir}/${key}.wav`;

  if (existsSync(cached)) {
    copyFileSync(cached, wav);
  } else {
    for (let attempt = 1; ; attempt++) {
      try {
        execFileSync('edge-tts', [
          '--voice', l.voice,
          `--rate=${l.rate}`,
          `--pitch=${l.pitch}`,
          '--text', cleanText,
          '--write-media', mp3,
        ], { stdio: 'pipe' });
        break;
      } catch (err) {
        if (attempt >= 4) throw err;
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, attempt * 1500);
      }
    }
    execFileSync('ffmpeg', [
      '-v', 'error', '-y', '-i', mp3,
      '-af', 'silenceremove=start_periods=1:start_silence=0.03:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.06:start_threshold=-45dB,areverse',
      '-ar', '22050', '-ac', '1', wav,
    ]);
    const d = measureWav(wav);
    if (!Number.isFinite(d) || d < 0.15) {
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mp3, '-ar', '22050', '-ac', '1', wav]);
    }
    copyFileSync(wav, cached);
  }
  l.dur = measureWav(wav);
  l.file = wav;
});

for (let i = 0; i + 1 < lines.length; i++) {
  if (lines[i].at + lines[i].dur > lines[i + 1].at) {
    console.warn(
      `overlap: "${lines[i].text.slice(0, 14)}…" runs ${(lines[i].at + lines[i].dur - lines[i + 1].at).toFixed(1)} s into the next line (scene ${lines[i].scene + 1}, t ${lines[i].t})`
    );
  }
}

if (lines.length === 0) {
  execFileSync('ffmpeg', [
    '-v', 'error', '-y',
    '-f', 'lavfi', '-i', 'anullsrc=r=22050:cl=mono',
    '-t', String(start),
    `out/${id}-voice.wav`,
  ]);
} else {
  const args = ['-v', 'error', '-y'];
  lines.forEach((l) => args.push('-i', l.file));
  const filter =
    lines.map((l, i) => `[${i}]adelay=${Math.round(l.at * 1000)}:all=1[a${i}]`).join(';') +
    ';' +
    lines.map((_, i) => `[a${i}]`).join('') +
    `amix=inputs=${lines.length}:normalize=0,apad=whole_dur=${start}[out]`;
  execFileSync('ffmpeg', [
    ...args,
    '-filter_complex', filter,
    '-map', '[out]',
    '-ar', '22050',
    '-ac', '1',
    '-t', String(start),
    `out/${id}-voice.wav`,
  ]);
}

writeFileSync(
  `universe/films/${id}.voice.json`,
  JSON.stringify(
    lines.map(({ scene, t, dur, text }) => ({
      scene,
      t,
      dur: Math.round(dur * 100) / 100,
      text,
    })),
    null,
    1
  )
);

const enLines = lines.filter((l) => l.en);
if (enLines.length > 0) {
  const srt = enLines
    .map((l, idx) => `${idx + 1}\n${formatSrtTime(l.at)} --> ${formatSrtTime(l.at + l.dur)}\n${l.en}\n`)
    .join('\n');
  writeFileSync(`out/${id}-en.srt`, srt, 'utf8');
  console.log(`${enLines.length} EN captions -> out/${id}-en.srt`);
}

rmSync(tmp, { recursive: true, force: true });
console.log(`${lines.length} lines, ${start} s -> out/${id}-voice.wav`);
