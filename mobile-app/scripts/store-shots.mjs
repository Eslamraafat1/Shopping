/**
 * Store pictures from the running app (its web build, on scripts/local-server.mts at port 4320).
 *   npm run export:web, start the server, then: node scripts/store-shots.mjs
 * Sizes: 1320x2868 for the App Store 6.9 inch slot, 1206x2622 for the 6.3 inch slot, 1080x1920 for Google Play. No alpha.
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { buildNetwork } from '../src/map/layout.ts';

// Playwright lives with the website's tests, so the app does not carry a second copy.
const { chromium } = createRequire(new URL('../../website/package.json', import.meta.url))('playwright');
const BASE = process.env.APP_WEB ?? 'http://localhost:4320', PASSWORD = process.env.DEMO_PASSWORD ?? 'belmarra-demo-2026';
const out = (p) => fileURLToPath(new URL(`../store/graphics/${p}`, import.meta.url));
const sizes = { 'ios-6.9': [440, 956, 3], 'ios-6.3': [402, 874, 3], play: [360, 640, 3] };
const browser = await chromium.launch({ channel: 'chrome' });

/** A commuter's parcel that is under way, found through the API so nothing here is written by hand. */
async function carrying(request) { const r = await (await request.get(`${BASE}/api/v1/me/commuter`)).json(); return r.carrying.find((c) => c.status === 'carrying' && c.state === 'in_transit') ?? r.carrying[0]; }
const shots = [
  ['1-draw', 'commuter', async (p) => {
    const get = async (path) => (await (await p.context().request.get(`${BASE}/api/v1${path}`)).json()).items, points = await get('/points'), lines = await get('/lines');
    await p.goto(`${BASE}/trip/new`); await p.waitForTimeout(3500);
    const c = await p.locator('canvas').first().boundingBox(), cdp = await p.context().newCDPSession(p), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    // A finger on the map, over the stations of one line, exactly as a person draws it.
    const net = buildNetwork(points, lines, { width: c.width, height: c.height, padX: 30, padY: 26 }), line = lines.find((x) => x.mode === 'metro') ?? lines[0], way = line.stops.map((x) => net.stations.get(x.pointId)).map((x) => [c.x + x.x, c.y + x.y]);
    await touch('touchStart', ...way[0]); for (let k = 1; k < way.length; k++) for (let i = 1; i <= 12; i++) { await touch('touchMove', way[k - 1][0] + ((way[k][0] - way[k - 1][0]) * i) / 12, way[k - 1][1] + ((way[k][1] - way[k - 1][1]) * i) / 12); await p.waitForTimeout(12); }
    await touch('touchEnd'); await p.waitForTimeout(700); }],
  ['2-carry', 'commuter', async (p) => { const c = await carrying(p.context().request); await p.goto(`${BASE}/carry/${c.shipmentId}`); await p.waitForTimeout(3500); }],
  ['3-week', 'commuter', async (p) => { await p.goto(`${BASE}/map`); await p.waitForTimeout(3500); }],
  ['4-safety', 'commuter', async (p) => { await p.goto(`${BASE}/safety`); await p.waitForTimeout(3000); }],
  ['5-company', 'company', async (p) => { await p.goto(`${BASE}/home`); await p.waitForTimeout(3500); }],
  ['6-parcel', 'company', async (p) => { await p.goto(`${BASE}/home`); const r = p.context().request, me = await (await r.get(`${BASE}/api/v1/me`)).json(), s = await (await r.get(`${BASE}/api/v1/companies/${me.companies[0].id}/shipments`)).json(); await p.goto(`${BASE}/shipment/${s.items.find((x) => x.state === 'settled' && x.cod)?.id ?? s.items[0].id}`); await p.waitForTimeout(3500); }],
  ['7-shop', 'point', async (p) => { await p.goto(`${BASE}/counter`); await p.waitForTimeout(3500); }],
];
for (const [size, [width, height, dpr]] of Object.entries(sizes)) for (const locale of ['ar', 'en']) {
  mkdirSync(out(`${size}/${locale}`), { recursive: true });
  for (const [name, who, go] of shots) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true, colorScheme: 'light', reducedMotion: 'reduce', locale: locale === 'ar' ? 'ar-EG' : 'en-US' });
    await context.addInitScript((p) => localStorage.setItem('belmarra.prefs', JSON.stringify(p)), { locale, theme: 'light', onboarded: true, role: who, companyId: null, pointId: null, tracked: [], blocked: [] });
    const r = await context.request.post(`${BASE}/api/auth/sign-in/email`, { data: { email: `${who}@demo.belmarra.test`, password: PASSWORD }, headers: { origin: BASE } });
    if (!r.ok()) throw new Error(`Sign in: ${r.status()}`);
    const page = await context.newPage(); await go(page);
    await sharp(await page.screenshot()).removeAlpha().png({ compressionLevel: 9, palette: true, quality: 95 }).toFile(out(`${size}/${locale}/${name}.png`));
    await context.close(); console.log(size, locale, name);
  }
}
await browser.close();
