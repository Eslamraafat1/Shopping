/** Every page in the sitemap and every portal screen: right status, no console errors, no sideways scroll on a small phone, one h1, no serious axe finding, no dead link. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type BrowserContext } from '@playwright/test';
import { base } from '../../playwright.config';

const PARTS = 4;
// Arabic is checked in daylight and English at night, so each page is seen in both themes.
const themeOf = (path: string) => (path.startsWith('/en') ? 'dark' : 'light');
async function look(context: BrowserContext, path: string, links?: Map<string, string>): Promise<string[]> {
  const page = await context.newPage(), wrong: string[] = [], say = (x: string) => wrong.push(`${path}: ${x}`);
  try {
    page.on('console', (m) => { if (m.type() === 'error') say(`console: ${m.text().slice(0, 260)}`); });
    page.on('pageerror', (e) => say(`error: ${e.message.slice(0, 260)}`));
    await page.emulateMedia({ colorScheme: themeOf(path), reducedMotion: 'reduce' });
    const r = await page.goto(path, { waitUntil: 'load' });
    if (r?.status() !== 200) say(`status ${r?.status()}`);
    await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'), undefined, { timeout: 15_000 }).catch(() => say('still loading'));
    const got = await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) { scrollTo(0, y); await new Promise((d) => setTimeout(d, 25)); }
      return { odd: /.{0,30}(?:\bNaN\b|\bundefined\b|\[object |Invalid Date).{0,30}/.exec(document.body.innerText)?.[0], over: document.documentElement.scrollWidth - document.documentElement.clientWidth, h1: document.querySelectorAll('h1').length, main: document.querySelectorAll('main').length, links: [...document.querySelectorAll('a[href]')].map((a) => (a as HTMLAnchorElement).href) };
    });
    if (got.odd) say(`shows "${got.odd}"`);
    if (got.over > 0) say(`overflows by ${got.over}px`);
    if (got.h1 !== 1) say(`${got.h1} h1`);
    if (got.main !== 1) say(`${got.main} main`);
    if (links) for (const h of got.links) if (h.startsWith(base)) { const u = h.split('#')[0]!; if (!links.has(u)) links.set(u, path); }
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    for (const v of axe.violations) if (v.impact === 'serious' || v.impact === 'critical') say(`axe ${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} [${n.any[0]?.message.slice(0, 140) ?? ''}]`).join(' ; ')}${v.nodes.length > 3 ? ` +${v.nodes.length - 3}` : ''}`);
  } catch (e) { say(`failed: ${(e as Error).message.slice(0, 200)}`); } finally { await page.close(); }
  return wrong;
}
const phone = { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, baseURL: base };

for (let part = 0; part < PARTS; part++) test(`public pages ${part + 1}/${PARTS}`, async ({ browser, request }) => {
  test.setTimeout(600_000);
  const xml = await (await request.get('/sitemap.xml')).text(), all = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname);
  expect(all.length).toBeGreaterThan(100);
  const context = await browser.newContext(phone), links = new Map<string, string>(), wrong: string[] = [];
  await context.addInitScript(() => localStorage.setItem('consent', '{"measure":false}'));
  // Not in the sitemap, and still seen by visitors.
  for (const p of ['sign-in', 'sign-in?join=company', 'sign-in?reset=x', 'offline', 'track']) all.push(`/ar/${p}`, `/en/${p}`);
  for (const path of [...new Set(all)].filter((_, i) => i % PARTS === part)) wrong.push(...await look(context, path, links));
  for (const [url, from] of links) { const r = await request.get(url, { maxRedirects: 5 }); if (r.status() >= 400) wrong.push(`${from}: dead link ${url} (${r.status()})`); }
  expect(wrong, wrong.join('\n')).toEqual([]);
});

const roles: [string, string][] = [['commuter', 'me'], ['company', 'company'], ['carrier', 'carrier'], ['point', 'point'], ['admin', 'admin']];
for (const [who, home] of roles) test(`portal screens, ${who}`, async ({ browser }) => {
  test.setTimeout(600_000);
  const context = await browser.newContext(phone);
  const r = await context.request.post('/api/auth/sign-in/email', { data: { email: `${who}@demo.belmarra.test`, password: 'belmarra-demo-2026' }, headers: { origin: base } });
  expect(r.ok()).toBe(true);
  const page = await context.newPage(), wrong: string[] = [];
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/ar/${home}`);
  await expect(page.locator(`nav a[href^="/ar/${home}"]`).first()).toBeAttached();
  const screens = await page.evaluate((h) => [...new Set([...document.querySelectorAll('a[href]')].map((a) => new URL((a as HTMLAnchorElement).href).pathname).filter((p) => p.startsWith(`/ar/${h}`)))], home);
  expect(screens.length).toBeGreaterThan(2);
  await page.close();
  // One parcel of each state a list shows, so the detail screens are seen as well.
  for (const list of screens.filter((s) => s.endsWith('/shipments'))) { const p = await context.newPage(); await p.goto(list); await p.waitForFunction(() => !document.querySelector('[aria-busy="true"]')); screens.push(...await p.evaluate((h) => { const seen = new Set<string>(); return [...document.querySelectorAll<HTMLAnchorElement>('main a[href]')].filter((a) => new URL(a.href).pathname.startsWith(`${h}/`) && !seen.has(a.closest('tr,li')?.textContent?.replace(/[\d٠-٩]/g, '').slice(-20) ?? a.href) && seen.add(a.closest('tr,li')?.textContent?.replace(/[\d٠-٩]/g, '').slice(-20) ?? a.href)).slice(0, 5).map((a) => new URL(a.href).pathname); }, list)); await p.close(); }
  for (const s of screens) for (const path of [s, s.replace('/ar', '/en')]) wrong.push(...await look(context, path));
  expect(wrong, wrong.join('\n')).toEqual([]);
});
