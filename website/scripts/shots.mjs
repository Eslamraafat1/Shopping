// Screenshots with one shared browser, several pages at a time, joined into one contact sheet.
// node scripts/shots.mjs home pricing --w=390,1440 --l=ar,en --t=light,dark --at=0,50,100 --out=home
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const args = process.argv.slice(2);
const opt = (n, d) => (args.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] ?? d).split(',');
// Written without a leading slash, because Git Bash turns "/" into a Windows path. "home" is the front page.
const routes = args.filter((a) => !a.startsWith('--')).map((r) => (r === 'home' ? '/' : `/${r}`));
const base = process.env.BASE_URL ?? 'http://localhost:4310';
const [out] = opt('out', 'shot');
const jobs = [];
for (const route of routes.length ? routes : ['/']) for (const l of opt('l', 'ar,en')) for (const p of opt('p', '').filter(Boolean).length ? opt('p', '') : opt('t', 'light,dark').flatMap((t) => opt('w', '390,1440').map((w) => `${w}:${t}`))) jobs.push({ route, l, t: p.split(':')[1], w: Number(p.split(':')[0]) });
mkdirSync('../qa', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const shots = [];
// --as=company signs in with a demo account first.
let storageState;
const [as] = opt('as', '');
if (as) {
  const c = await browser.newContext({ baseURL: base });
  const r = await c.request.post('/api/auth/sign-in/email', { data: { email: `${as}@demo.belmarra.test`, password: 'belmarra-demo-2026' }, headers: { origin: base }, timeout: 120_000 });
  if (!r.ok()) throw new Error(`Sign-in failed: ${r.status()} ${await r.text()}`);
  storageState = await c.storageState();
  await c.close();
}
let problems = 0;
async function shoot(job) {
  const phone = job.w < 768;
  const context = await browser.newContext({ storageState, viewport: { width: job.w, height: phone ? 844 : Math.round(job.w * 0.5625) }, colorScheme: job.t, isMobile: phone, hasTouch: phone, reducedMotion: args.includes('--reduced') ? 'reduce' : 'no-preference' });
  const page = await context.newPage();
  const notes = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) notes.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => notes.push(e.message));
  const res = await page.goto(`${base}/${job.l}${job.route === '/' ? '' : job.route}`, { waitUntil: 'load', timeout: 90_000 });
  if (!res.ok()) notes.push(`HTTP ${res.status()}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'), undefined, { timeout: 20_000 }).catch(() => notes.push('still loading'));
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (over > 0) notes.push(`overflows sideways by ${over}px`);
  for (const at of opt('at', '0')) {
    await page.evaluate((p) => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * p), Number(at) / 100);
    await page.waitForTimeout(Number(opt('wait', '400')[0]));
    shots.push({ key: `${job.route}|${job.l}|${job.t}|${String(job.w).padStart(4, '0')}|${at.padStart(3, '0')}`, w: job.w, buffer: await page.screenshot() });
  }
  if (notes.length) { problems += notes.length; console.log(`! ${job.route} ${job.l} ${job.t} ${job.w}: ${[...new Set(notes)].join(' | ')}`); }
  await context.close();
}
// The first page compiles the route; the rest share the result.
await shoot(jobs.shift());
await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await shoot(jobs.shift()); }));
await browser.close();
shots.sort((a, b) => a.key.localeCompare(b.key));
const height = Number(opt('h', '520')[0]);
const tiles = await Promise.all(shots.map(async (s) => { const { data, info } = await sharp(s.buffer).resize({ height }).png().toBuffer({ resolveWithObject: true }); return { data, w: info.width }; }));
const max = Number(opt('sheet', '1960')[0]);
let x = 0, y = 0;
const placed = tiles.map((t) => { if (x > 0 && x + t.w > max) { x = 0; y += height + 8; } const p = { input: t.data, left: x, top: y }; x += t.w + 8; return p; });
await sharp({ create: { width: max, height: y + height, channels: 3, background: '#888' } }).composite(placed).png().toFile(`../qa/${out}.png`);
console.log(`${shots.length} shots, ${problems} problems -> qa/${out}.png`);
