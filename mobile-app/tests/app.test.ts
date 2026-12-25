import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { Line, Point, Reason } from '@/api/types';
import { brand } from '@/config/brand';
import { tokens } from '@/config/tokens';
import { toE164 } from '@/engines/phone';
import { clock, money, num, percent, time, weekdays, when } from '@/lib/format';
import { errorLabel, stateLabel } from '@/lib/labels';
import { appPath, scannedValue, trackingCode } from '@/lib/links';
import { describeReason } from '@/lib/reasons';
import { clockText, digits, forward, fromClock, ltr, needsRestart, toClock, toMinor } from '@/lib/rtl';
import { bend, between, buildNetwork, extend, lineOf, nearest, placeLabels, rideMinutes, routePath, rounded } from '@/map/layout';

const website = fileURLToPath(new URL('../../website/', import.meta.url));

describe('formatting', () => {
  it('writes money in each language, from minor units', () => {
    expect(money(4500, 'ar')).toBe('٤٥ جنيه'); expect(money(4500, 'en')).toBe('EGP 45');
    expect(money(4550, 'ar')).toBe('٤٥٫٥٠ جنيه'); expect(money(4550, 'en')).toBe('EGP 45.50');
  });
  it('uses Arabic digits in Arabic and Latin digits in English', () => {
    expect(num(1234, 'ar')).toMatch(/^[٠-٩٬]+$/); expect(num(1234, 'en')).toBe('1,234'); expect(percent(9050, 'ar')).toMatch(/[٠-٩]/);
    expect(clockText('08:05', 'ar')).toBe('٠٨:٠٥'); expect(clockText('08:05', 'en')).toBe('08:05');
  });
  it('shows Cairo time, summer and winter', () => {
    expect(time('2026-01-10T06:00:00Z', 'en')).toMatch(/^0?8:00/); expect(time('2026-07-10T06:00:00Z', 'en')).toMatch(/^0?9:00/);
    expect(clock(480, 'en')).toMatch(/^0?8:00/); expect(when('2026-01-10T06:00:00Z', 'ar')).toContain('،');
  });
  it('starts the week on Sunday, as the API does', () => { expect(weekdays('en')[0]).toBe('Sunday'); expect(weekdays('ar')).toHaveLength(7); });
});

describe('right to left', () => {
  it('asks for a restart only when the direction changes', () => {
    expect(needsRestart('ar', false)).toBe(true); expect(needsRestart('en', true)).toBe(true); expect(needsRestart('ar', true)).toBe(false); expect(needsRestart('en', false)).toBe(false);
  });
  it('moves forward to the left in Arabic', () => { expect(forward('ar')).toBe(-1); expect(forward('en')).toBe(1); });
  it('isolates codes', () => expect(ltr('BM-1')).toBe('\u2066BM-1\u2069'));
  it('reads digits from any keyboard', () => { expect(digits('١٢٣٤٥٦')).toBe('123456'); expect(digits('۱۲ 34-5678', 6)).toBe('123456'); });
  it('reads amounts without floating point', () => {
    expect(toMinor('٤٥٫٥')).toBe(4550); expect(toMinor('0.29')).toBe(29); expect(toMinor('1.005')).toBeNull(); expect(toMinor('')).toBeNull(); expect(toMinor('-5')).toBeNull();
  });
  it('turns minutes into a clock and back', () => { expect(toClock(485)).toBe('08:05'); expect(fromClock('08:05')).toBe(485); });
  it('normalises Egyptian mobiles', () => { expect(toE164('٠١٠١٢٣٤٥٦٧٨', 'EG')).toBe('+201012345678'); expect(toE164('0212345678', 'EG')).toBeNull(); });
});

describe('links and labels', () => {
  it('opens web links, app links and old links on the same screen', () => {
    for (const x of ['https://belmarra.app/ar/track/HEFKH9B5J4NN', 'https://belmarra.app/en/track/hefkh9b5j4nn?x=1', 'belmarra://track/HEFKH9B5J4NN', '/ar/track/HEFKH9B5J4NN', 'exp://192.168.1.2:8081/--/track/HEFKH9B5J4NN']) expect(appPath(x), x).toBe('/track/HEFKH9B5J4NN');
    expect(appPath('https://belmarra.app/ar')).toBe('/');
  });
  it('reads a label, a link in a QR and a seal', () => {
    expect(trackingCode('https://belmarra.app/ar/track/HEFKH9B5J4NN')).toBe('HEFKH9B5J4NN'); expect(scannedValue(' bm-001000 ')).toBe('BM-001000'); expect(trackingCode('BM-001000')).toBeNull();
  });
  it('has a sentence for each state and error in both languages', () => {
    for (const s of ['draft', 'matching', 'in_transit', 'incident', 'settled']) expect(stateLabel(s, 'ar')).not.toBe(stateLabel(s, 'en'));
    expect(errorLabel('offer_taken', 'ar')).toMatch(/سبقك/);
  });
});

const point = (id: string, lat: number, lng: number): Point => ({ id, areaId: id, kind: 'meeting', nameAr: id, nameEn: id, directionsAr: null, directionsEn: null, lat, lng, opensMin: 0, closesMin: 1440 });
const points = [point('n', 30.1, 31.24), point('c', 30.05, 31.25), point('s', 29.9, 31.3), point('e', 30.06, 31.4), point('off', 30, 30)];
const line = (id: string, stops: [string, number][]): Line => ({ id, slug: id, nameAr: id, nameEn: id, mode: 'metro', color: 'sky', stops: stops.map(([pointId, minutesFromStart]) => ({ pointId, minutesFromStart })) });
const lines = [line('A', [['n', 0], ['c', 10], ['s', 30]]), line('B', [['c', 0], ['e', 15]])];

describe('the line map', () => {
  const net = buildNetwork(points, lines, { width: 300, height: 400, padX: 20, padY: 20 });
  it('gives each station a row of its own, north up', () => {
    expect(net.stations.size).toBe(4); expect(new Set([...net.stations.values()].map((s) => s.y)).size).toBe(4);
    expect(net.stations.get('n')!.y).toBeLessThan(net.stations.get('s')!.y); expect(net.stations.get('e')!.x).toBeGreaterThan(net.stations.get('n')!.x);
  });
  it('turns only at 45 and 90 degrees', () => {
    const p = bend({ x: 0, y: 0 }, { x: 100, y: 40 });
    for (let i = 1; i < p.length; i++) expect(Math.abs(Math.round((Math.atan2(p[i]!.y - p[i - 1]!.y, p[i]!.x - p[i - 1]!.x) * 180) / Math.PI)) % 45).toBe(0);
    expect(p.at(-1)).toEqual({ x: 100, y: 40 }); expect(rounded(p)).toMatch(/^M0 0L.*Q/);
  });
  it('fills in the stations a quick finger skipped', () => expect(extend(net, ['n'], 'e')).toEqual(['n', 'c', 'e']));
  it('takes the line back when the finger goes back', () => { expect(extend(net, ['n', 'c', 's'], 'c')).toEqual(['n', 'c']); expect(extend(net, ['n', 'c', 's'], 'e')).toEqual(['n', 'c', 'e']); });
  it('knows the line, the minutes and the nearest station', () => {
    expect(lineOf(net, lines, ['n', 'c', 's'])?.id).toBe('A'); expect(lineOf(net, lines, ['n', 'c', 'e'])).toBeNull();
    expect(rideMinutes(lines, ['n', 'c', 'e'])).toBe(25); expect(between(net, 'n', 'off')).toBeNull();
    const c = net.stations.get('c')!; expect(nearest(net, { x: c.x + 5, y: c.y }, 30)).toBe('c'); expect(nearest(net, { x: -500, y: 0 }, 30)).toBeNull();
    expect(routePath(net, ['n', 'c'])).toMatch(/^M/);
  });
});

/** WCAG contrast, for every pair the app puts together. */
const lum = (h: string): number => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
const contrast = (a: string, b: string): number => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
describe('names on the map', () => {
  it('keeps every name on the map and apart from the others', () => {
    const box = { width: 390, height: 430 }, net = buildNetwork(points, lines, { ...box, padX: 30, padY: 26 }), at = [...placeLabels(net, box, () => 60, new Set()).values()];
    expect(at).toHaveLength(net.stations.size);
    for (const [i, a] of at.entries()) { expect(a.left).toBeGreaterThanOrEqual(0); expect(a.left + a.width).toBeLessThanOrEqual(box.width); for (const b of at.slice(i + 1)) expect(a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + 24 && b.top < a.top + 24).toBe(false); }
  });
});
describe('colours', () => {
  it.each(['light', 'dark'] as const)('are readable in %s', (mode) => {
    const c = tokens[mode];
    for (const bg of [c.bg, c.surface]) for (const fg of [c.ink, c.inkMuted, c.aubergine, c.ok, c.warn, c.bad]) expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
    for (const field of [c.mango, c.sky, c.pistachio]) expect(contrast(c.onLine, field)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.onAubergine, c.aubergine)).toBeGreaterThanOrEqual(4.5); expect(contrast(c.surface, c.bad)).toBeGreaterThanOrEqual(4.5);
  });
});

describe.skipIf(!existsSync(website))('the copy shared with the website', () => {
  it('has not drifted', () => expect(() => execFileSync(process.execPath, [`${website}scripts/sync-contract.mjs`, '--check'], { stdio: 'pipe' })).not.toThrow());
  it('gives reasons in the same words', async () => {
    const site = (await import(/* @vite-ignore */ pathToFileURL(`${website}src/engines/matching.ts`).href)) as { describeReason: typeof describeReason };
    const all: Reason[] = [{ code: 'pickup_on_route' }, { code: 'dropoff_on_route' }, ...[1, 2, 7, 25].flatMap((minutes): Reason[] => [{ code: 'pickup_walk', minutes }, { code: 'dropoff_walk', minutes }, { code: 'arrives_early', minutes }])];
    for (const r of all) for (const l of ['ar', 'en'] as const) expect(describeReason(r, l)).toBe(site.describeReason(r, l));
  });
  it('says long times in hours and days', () => { expect(describeReason({ code: 'arrives_early', minutes: 2001 }, 'ar')).toBe('هتوصل قبل الميعاد بـ ٣٣ ساعة'); expect(describeReason({ code: 'arrives_early', minutes: 130 }, 'en')).toBe('Arrives 2 hours before the deadline'); expect(describeReason({ code: 'arrives_early', minutes: 4400 }, 'ar')).toBe('هتوصل قبل الميعاد بـ ٣ أيام'); });
  it('uses the app identifiers from the brand', () => { expect(brand.bundleId).toMatch(/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/); expect(brand.appScheme).toMatch(/^[a-z]+$/); });
});
