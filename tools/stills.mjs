// Stills of a scene at given times, on one contact sheet.
//   node tools/stills.mjs <film id> <style> <name> t1 t2 ...   ->  shots/<name>-<t>.jpg   ("story:<id>" also works)
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const [scene = 'little-mermaid', style = 'paper', name = 'still', ...times] = process.argv.slice(2);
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
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(e.message));
  const t0 = Date.now();
  await page.goto(`http://localhost:${process.env.FILM_PORT ?? 5184}/play.html?story=${scene.replace('story:', '')}&style=${style}&film=1&w=1280`);
  await page.waitForFunction(() => window.play && window.play.ready, null, { timeout: 120000 }).catch(() => {});
  console.log('load ms', Date.now() - t0);
  for (const t of times.map(Number)) {
    const ms = await page.evaluate((t) => { const a = performance.now(); window.play.render(t); return performance.now() - a; }, t);
    const f = `shots/${name}-${String(t).padStart(4, '0')}.jpg`;
    await page.locator('canvas').screenshot({ path: f, type: 'jpeg', quality: 88 });
    console.log(f, `${ms.toFixed(1)} ms`);
  }
  if (errs.length) console.log('ERRORS:', errs.slice(0, 6).join('\n'));
} finally { await browser.close(); }
