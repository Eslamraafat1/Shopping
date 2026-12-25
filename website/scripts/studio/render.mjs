// Renders studio scenes with headless Chrome. node scripts/studio/render.mjs lineup --w=1600 --h=900 --passes=60
import { createReadStream, mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const here = fileURLToPath(new URL('.', import.meta.url)), modules = join(here, '../../node_modules');
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
/** Opens the studio once and returns a function that takes pictures. */
export async function openStudio() {
  const server = createServer((req, res) => {
    const path = normalize(new URL(req.url, 'http://x').pathname), file = path.startsWith('/three') || path.startsWith('\\three') ? join(modules, path) : join(here, path);
    createReadStream(file).on('error', () => { res.statusCode = 404; res.end(); }).once('open', () => res.setHeader('content-type', types[extname(file)] ?? 'application/octet-stream')).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] }), url = `http://127.0.0.1:${server.address().port}/studio.html`;
  return {
    async shoot(name, { width, height, passes = 120, variant } = {}) {
      const page = await browser.newPage({ viewport: { width: 400, height: 300 } }); const errors = [];
      page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      try {
        await page.goto(url); await page.waitForFunction(() => window.ready, undefined, { timeout: 30_000 }).catch(() => { throw new Error(errors.join('\n') || 'studio did not load'); });
        const time = await page.evaluate(([n, w, h, p, v]) => window.shoot(n, w, h, p, v), [name, width, height, passes, variant]);
        const data = await page.evaluate(() => document.getElementById('c').toDataURL('image/png'));
        return { buffer: Buffer.from(data.split(',')[1], 'base64'), time, errors };
      } finally { await page.close(); }
    },
    /** Runs a function inside the studio page. */
    async page(run) { const page = await browser.newPage(); page.on('pageerror', (e) => console.error(e.message)); await page.goto(url); await page.waitForFunction(() => window.ready); try { return await page.evaluate(run); } finally { await page.close(); } },
    async close() { await browser.close(); server.close(); },
  };
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) void (async () => {
  const opt = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] ?? d, studio = await openStudio();
  mkdirSync(join(here, '../../../qa/studio'), { recursive: true });
  for (const name of process.argv.slice(2).filter((a) => !a.startsWith('--'))) {
    try { const r = await studio.shoot(name, { width: Number(opt('w', 1600)), height: Number(opt('h', 900)), passes: Number(opt('passes', 40)), variant: opt('v', undefined) }); writeFileSync(join(here, `../../../qa/studio/${name}${opt('v', '') ? `-${opt('v', '')}` : ''}.png`), r.buffer); console.log(name, r.time, r.errors.slice(0, 3).join(' | ').slice(0, 1500)); } catch (e) { console.log(name, 'FAILED', e.message.slice(0, 1500)); }
  }
  await studio.close();
})();
