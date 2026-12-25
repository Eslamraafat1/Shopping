/**
 * An invented city used to show how density creates same-day delivery. It is a simulation with stated
 * assumptions, not a measurement: two trips a day each, one person in ten carries, two carriers per promise.
 */
export interface District { x: number; y: number; hub: boolean }
export interface Thread { from: number; to: number; bend: [number, number]; carries: boolean; shift: number }
export const CITY = { w: 15, h: 8 }, CARRY_SHARE = 0.1, MIN_CARRIERS = 2, MAX_PEOPLE = 10_000;
const spots: [number, number, 0 | 1][] = [[7, 4, 1], [5, 3, 1], [9, 5, 1], [8, 2, 1], [5, 5, 1], [2, 2, 0], [1, 4, 0], [2, 6, 0], [3, 1, 0], [4, 7, 0], [6, 1, 0], [7, 6, 0], [10, 1, 0], [11, 3, 0], [12, 5, 0], [11, 7, 0], [13, 2, 0], [14, 4, 0], [13, 6, 0], [9, 7, 0], [3, 4, 0], [1, 1, 0], [12, 1, 0], [6, 7, 0]];
export const districts: readonly District[] = spots.map(([x, y, h]) => ({ x, y, hub: h === 1 }));
const hash = (i: number, k: number): number => { let h = Math.imul(i + 1, 374761393) ^ Math.imul(k + 11, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Diagonal first, then straight: the way lines run on a transit map. */
export function bendOf(a: { x: number; y: number }, b: { x: number; y: number }): [number, number] { const dx = b.x - a.x, dy = b.y - a.y, m = Math.min(Math.abs(dx), Math.abs(dy)); return [a.x + Math.sign(dx) * m, a.y + Math.sign(dy) * m]; }
const near = (p: District, a: readonly [number, number], b: readonly [number, number]): number | null => { const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, t = q ? Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.y - a[1]) * dy) / q)) : 0; return Math.hypot(p.x - a[0] - t * dx, p.y - a[1] - t * dy) <= 0.75 ? t : null; };
const routes = new Map<number, number[]>();
/** Districts a trip passes, in order. */
export function stops(from: number, to: number): number[] {
  const key = from * 100 + to, had = routes.get(key); if (had) return had; const a = districts[from]!, b = districts[to]!, c = bendOf(a, b);
  const list = districts.map((d, i) => { const t1 = near(d, [a.x, a.y], c), t2 = near(d, c, [b.x, b.y]); return { i, t: i === from ? -1 : i === to ? 3 : t1 ?? (t2 === null ? null : 1 + t2) }; }).filter((x): x is { i: number; t: number } => x.t !== null).sort((p, q) => p.t - q.t).map((x) => x.i); routes.set(key, list); return list;
}
export function thread(i: number): Thread {
  const home = Math.floor(hash(i, 1) * districts.length); let work = hash(i, 2) < 0.6 ? Math.floor(hash(i, 3) * 5) : Math.floor(hash(i, 3) * districts.length); if (work === home) work = (work + 1 + Math.floor(hash(i, 5) * 4)) % districts.length;
  return { from: work, to: home, bend: bendOf(districts[work]!, districts[home]!), carries: hash(i, 4) < CARRY_SHARE, shift: hash(i, 6) - 0.5 };
}
export interface Weave { carriers: number; sameDay: boolean[]; covered: number }
/** An order leaves a shop district after noon. A district gets same-day when at least three of the five shop districts reach it with two independent people who leave after it is ready; half of them leave earlier. */
export function weave(people: number): Weave {
  const n = Math.max(0, Math.min(MAX_PEOPLE, Math.floor(people))), size = districts.length, hubs = districts.flatMap((d, i) => (d.hub ? [i] : [])), seen = hubs.map(() => new Uint16Array(size)); let carriers = 0;
  for (let i = 0; i < n; i++) { const th = thread(i); if (!th.carries) continue; carriers++; if (th.shift < 0) continue; const path = stops(th.from, th.to); hubs.forEach((h, k) => { const at = path.indexOf(h); if (at >= 0) for (let j = at + 1; j < path.length; j++) seen[k]![path[j]!]!++; }); }
  const sameDay = districts.map((_, d) => { const ways = hubs.filter((h, k) => h !== d && seen[k]![d]! >= MIN_CARRIERS).length; return ways >= 3; });
  return { carriers, sameDay, covered: sameDay.filter(Boolean).length };
}
