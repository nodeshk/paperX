// Films a scene frame by frame (the scene is a function of time, so the result is exact).
//   node tools/film.mjs <film id> <style> [width] [fps=30] [--ratio 9:16]   ->  out/<id>-<style>.mp4   ("story:<id>" also works)
// Width defaults to 1280 (720 for 9:16).
import { chromium } from 'playwright-core';
import { mkdirSync, rmSync, writeFileSync, existsSync, renameSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const argv = process.argv.slice(2);
const tall = argv.includes('--ratio') && argv[argv.indexOf('--ratio') + 1] === '9:16';
const resume = argv.includes('--resume');
const [scene = 'little-mermaid', style = 'paper', width = tall ? '720' : '1280', fps = '30'] = argv.filter((a, i) => a !== '--ratio' && argv[i - 1] !== '--ratio' && a !== '--resume');
const dir = `out/frames-${scene.replace(':', '-')}-${style}`;
if (!resume) rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const isValidJpg = (f) => {
  if (!existsSync(f)) return false;
  const b = readFileSync(f);
  return b.length > 1000 && b[b.length - 2] === 0xff && b[b.length - 1] === 0xd9;
};
const isMac = process.platform === 'darwin';
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: isMac
    ? ['--use-angle=metal', '--enable-gpu']
    : ['--no-sandbox', '--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${process.env.FILM_PORT ?? 5184}/play.html?story=${scene.replace('story:', '')}&style=${style}&film=1&w=${width}${tall ? '&ratio=9:16' : ''}`);
  await page.waitForFunction(() => window.play && window.play.ready, null, { timeout: 1200000 });
  const dur = await page.evaluate(() => window.play.duration);
  const n = Math.round(dur * Number(fps));
  const t0 = Date.now();
  let skipped = 0;
  let rendered = 0;
  for (let i = 0; i < n; i++) {
    const fp = `${dir}/${String(i).padStart(5, '0')}.jpg`;
    if (resume && isValidJpg(fp)) {
      skipped++;
      continue;
    }
    // the dev server reloads the page whenever someone saves a drawing file: wait for it and take the frame again
    let data = null;
    for (let tries = 0; !data; tries++) {
      try { data = await page.evaluate((t) => { window.play.render(t); return document.getElementById('c').toDataURL('image/jpeg', 0.93); }, i / Number(fps)); }
      catch (e) {
        if (tries > 20) throw e;
        await page.waitForTimeout(400);
        await page.waitForFunction(() => window.play && window.play.ready, null, { timeout: 1200000 }).catch(() => {});
      }
    }
    writeFileSync(fp, Buffer.from(data.split(',')[1], 'base64'));
    rendered++;
    if (i % 150 === 0) console.log(`frame ${i}/${n}`);
  }
  console.log(`${n} frames (${rendered} rendered, ${skipped} skipped) in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
} finally { await browser.close(); }
const out = `out/${scene.replace('story:', '')}-${style}${tall ? '-tall' : ''}.mp4`;
execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', fps, '-i', `${dir}/%05d.jpg`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]);
rmSync(dir, { recursive: true, force: true });
// a voiced film gets its narration track
const voice = `out/${scene.replace('story:', '')}-voice.wav`;
if (existsSync(voice)) {
  const silent = out.replace('.mp4', '-silent.mp4');
  renameSync(out, silent);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', silent, '-i', voice, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-shortest', '-movflags', '+faststart', out]);
  rmSync(silent);
}
console.log(out);
