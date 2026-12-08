// Stills of a scene at given times, on one contact sheet.
//   node tools/stills.mjs <film id> <style> <name> t1 t2 ...   ->  shots/<name>-<t>.jpg   ("story:<id>" also works)
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const argv = process.argv.slice(2);
const tall = argv.includes('--ratio') && argv[argv.indexOf('--ratio') + 1] === '9:16';
const [scene = 'little-mermaid', style = 'paper', name = 'still', ...times] = argv.filter((a, i) => a !== '--ratio' && argv[i - 1] !== '--ratio');
const w = tall ? 720 : 1280;
const h = tall ? 1280 : 720;
mkdirSync('shots', { recursive: true });
const isMac = process.platform === 'darwin';
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: isMac
    ? ['--use-angle=metal', '--enable-gpu']
    : ['--no-sandbox', '--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(e.message));
  const t0 = Date.now();
  await page.goto(`http://localhost:${process.env.FILM_PORT ?? 5184}/play.html?story=${scene.replace('story:', '')}&style=${style}&film=1&w=${w}${tall ? '&ratio=9:16' : ''}`);
  await page.waitForFunction(() => window.play && window.play.ready, null, { timeout: 1200000 });
  console.log('load ms', Date.now() - t0);
  for (const t of times.map(Number)) {
    const res = await page.evaluate((t) => {
      const a = performance.now();
      window.play.render(t);
      const data = document.getElementById('c').toDataURL('image/jpeg', 0.90);
      return { ms: performance.now() - a, data };
    }, t);
    const f = `shots/${name}-${String(t).padStart(4, '0')}.jpg`;
    writeFileSync(f, Buffer.from(res.data.split(',')[1], 'base64'));
    console.log(f, `${res.ms.toFixed(1)} ms`);
  }
  if (errs.length) console.log('ERRORS:', errs.slice(0, 6).join('\n'));
} finally { await browser.close(); }
