import type { Line, Point } from '@/api/types';

/**
 * Our own line map. Like every metro map it keeps the order of places, not their distances:
 * each station gets a row of its own, so names never collide, and lines run at 45 and 90 degrees.
 */
export type XY = { x: number; y: number };
export type Station = XY & { id: string; lines: string[] };
export type Edge = { a: string; b: string; lines: string[] };
export type Network = { stations: Map<string, Station>; edges: Edge[]; near: Map<string, string[]> };
export type Box = { width: number; height: number; padX: number; padY: number };

const rank = (values: { id: string; v: number }[]): Map<string, number> => {
  const sorted = [...values].sort((a, b) => a.v - b.v || a.id.localeCompare(b.id));
  return new Map(sorted.map((s, i) => [s.id, sorted.length > 1 ? i / (sorted.length - 1) : 0.5]));
};
const key = (a: string, b: string): string => (a < b ? `${a}|${b}` : `${b}|${a}`);

export function buildNetwork(points: readonly Point[], lines: readonly Line[], box: Box): Network {
  const used = new Set(lines.flatMap((l) => l.stops.map((s) => s.pointId)));
  const on = points.filter((p) => used.has(p.id));
  // North is up and east is right in every language: a map is not text.
  const across = rank(on.map((p) => ({ id: p.id, v: p.lng }))), down = rank(on.map((p) => ({ id: p.id, v: -p.lat })));
  const stations = new Map<string, Station>(on.map((p) => [p.id, {
    id: p.id, lines: lines.filter((l) => l.stops.some((s) => s.pointId === p.id)).map((l) => l.id),
    x: box.padX + across.get(p.id)! * (box.width - 2 * box.padX), y: box.padY + down.get(p.id)! * (box.height - 2 * box.padY),
  }]));
  const edges = new Map<string, Edge>();
  for (const l of lines) for (let i = 1; i < l.stops.length; i++) {
    const a = l.stops[i - 1]!.pointId, b = l.stops[i]!.pointId;
    if (!stations.has(a) || !stations.has(b)) continue;
    const e = edges.get(key(a, b)) ?? { a: a < b ? a : b, b: a < b ? b : a, lines: [] };
    if (!e.lines.includes(l.id)) e.lines.push(l.id);
    edges.set(key(a, b), e);
  }
  const near = new Map<string, string[]>();
  for (const e of edges.values()) { near.set(e.a, [...(near.get(e.a) ?? []), e.b]); near.set(e.b, [...(near.get(e.b) ?? []), e.a]); }
  return { stations, edges: [...edges.values()], near };
}

/** Straight, one 45 degree turn in the middle, straight again. */
export function bend(a: XY, b: XY): XY[] {
  const dx = b.x - a.x, dy = b.y - a.y, w = Math.abs(dx), h = Math.abs(dy), d = Math.min(w, h), sx = Math.sign(dx), sy = Math.sign(dy);
  if (d < 1 || Math.abs(w - h) < 1) return [a, b];
  const rest = (Math.max(w, h) - d) / 2;
  const p = w > h ? { x: a.x + sx * rest, y: a.y } : { x: a.x, y: a.y + sy * rest };
  return [a, p, { x: p.x + sx * d, y: p.y + sy * d }, b];
}
const r1 = (n: number): number => Math.round(n * 10) / 10;
/** An SVG path with rounded corners. */
export function rounded(points: readonly XY[], radius = 12): string {
  if (points.length === 0) return '';
  let d = `M${r1(points[0]!.x)} ${r1(points[0]!.y)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i - 1]!, c = points[i]!, n = points[i + 1]!;
    const la = Math.hypot(c.x - p.x, c.y - p.y), lb = Math.hypot(n.x - c.x, n.y - c.y), r = Math.min(radius, la / 2, lb / 2);
    if (r < 0.5) { d += `L${r1(c.x)} ${r1(c.y)}`; continue; }
    d += `L${r1(c.x + ((p.x - c.x) / la) * r)} ${r1(c.y + ((p.y - c.y) / la) * r)}Q${r1(c.x)} ${r1(c.y)} ${r1(c.x + ((n.x - c.x) / lb) * r)} ${r1(c.y + ((n.y - c.y) / lb) * r)}`;
  }
  const z = points.at(-1)!;
  return points.length > 1 ? `${d}L${r1(z.x)} ${r1(z.y)}` : d;
}
export function routePath(net: Network, ids: readonly string[], end?: XY): string {
  const pts: XY[] = [];
  for (let i = 0; i < ids.length; i++) {
    const s = net.stations.get(ids[i]!);
    if (!s) continue;
    // The same bend whichever way it is travelled, so the drawn line lies exactly on the map's line.
    const before = i > 0 ? net.stations.get(ids[i - 1]!) : undefined;
    if (!before) pts.push({ x: s.x, y: s.y });
    else pts.push(...(before.id < s.id ? bend(before, s) : bend(s, before).reverse()).slice(1));
  }
  if (end && pts.length) pts.push(end);
  return rounded(pts);
}
/** Lines that share a stretch run side by side. */
export function edgePath(net: Network, e: Edge, index: number, gap: number): string {
  const a = net.stations.get(e.a)!, b = net.stations.get(e.b)!, len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const off = (index - (e.lines.length - 1) / 2) * gap, o = { x: (-(b.y - a.y) / len) * off, y: ((b.x - a.x) / len) * off };
  return rounded(bend({ x: a.x + o.x, y: a.y + o.y }, { x: b.x + o.x, y: b.y + o.y }));
}

/** The fewest stops between two stations, both ends included. */
export function between(net: Network, from: string, to: string): string[] | null {
  const back = new Map<string, string | null>([[from, null]]), queue = [from];
  for (let at = queue.shift(); at !== undefined; at = queue.shift()) {
    if (at === to) { const out: string[] = []; for (let s: string | null = to; s !== null; s = back.get(s) ?? null) out.unshift(s); return out; }
    for (const n of net.near.get(at) ?? []) if (!back.has(n)) { back.set(n, at); queue.push(n); }
  }
  return null;
}
export function nearest(net: Network, p: XY, reach: number): string | null {
  let best: string | null = null, d = reach;
  for (const s of net.stations.values()) { const x = Math.hypot(s.x - p.x, s.y - p.y); if (x < d) { d = x; best = s.id; } }
  return best;
}
/** The finger moved over a station: go on to it, or take back what was drawn past it. */
export function extend(net: Network, route: readonly string[], station: string): string[] {
  const at = route.indexOf(station);
  if (at >= 0) return route.slice(0, at + 1);
  const last = route.at(-1);
  if (last === undefined) return [station];
  const way = between(net, last, station);
  if (!way) return [...route];
  let out = [...route];
  for (const s of way.slice(1)) { const k = out.indexOf(s); out = k >= 0 ? out.slice(0, k + 1) : [...out, s]; }
  return out;
}
/** The one line that serves the whole route, if there is one. */
export function lineOf(net: Network, lines: readonly Line[], route: readonly string[]): Line | null {
  if (route.length < 2) return null;
  const edges = route.slice(1).map((b, i) => net.edges.find((e) => key(e.a, e.b) === key(route[i]!, b)));
  return lines.find((l) => edges.every((e) => e?.lines.includes(l.id))) ?? null;
}
/** Minutes between stops, from the lines' own timetable; the quickest line for each stretch. */
export function rideMinutes(lines: readonly Line[], route: readonly string[]): number | null {
  let sum = 0;
  for (let i = 1; i < route.length; i++) {
    const options = lines.flatMap((l) => { const a = l.stops.find((s) => s.pointId === route[i - 1]), b = l.stops.find((s) => s.pointId === route[i]); return a && b ? [Math.abs(a.minutesFromStart - b.minutesFromStart)] : []; });
    if (options.length === 0) return null;
    sum += Math.min(...options);
  }
  return sum;
}

export type Label = { left: number; top: number; width: number; /** Nothing runs under it, so it needs no patch behind it. */ clear: boolean };
/** Puts each name where no line, station or other name is, beside its station first. */
export function placeLabels(net: Network, box: { width: number; height: number }, wide: (id: string) => number, strong: ReadonlySet<string>, height = 24): Map<string, Label> {
  const dots: (XY & { w: number })[] = [], out = new Map<string, Label>(), taken: Label[] = [];
  for (const e of net.edges) {
    const w = strong.has(e.a) && strong.has(e.b) ? 3 : 1, way = bend(net.stations.get(e.a)!, net.stations.get(e.b)!);
    for (let i = 1; i < way.length; i++) { const a = way[i - 1]!, b = way[i]!, n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 5)); for (let k = 0; k <= n; k++) dots.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n, w }); }
  }
  const half = height / 2, thick = 7;
  for (const s of [...net.stations.values()].sort((a, b) => Number(strong.has(b.id)) - Number(strong.has(a.id)) || a.y - b.y)) {
    const w = wide(s.id), gap = 18, near = 11;
    const spots: XY[] = [
      { x: s.x + gap, y: s.y - half }, { x: s.x - gap - w, y: s.y - half },
      { x: s.x + near, y: s.y - height - 5 }, { x: s.x - near - w, y: s.y - height - 5 }, { x: s.x + near, y: s.y + 5 }, { x: s.x - near - w, y: s.y + 5 },
      { x: s.x - w / 2, y: s.y - height - 14 }, { x: s.x - w / 2, y: s.y + 14 },
    ];
    let best: Label | null = null, least = Infinity;
    spots.forEach((p, i) => {
      let cost = i * 0.4;
      if (p.x < 2 || p.x + w > box.width - 2 || p.y < 0 || p.y + height > box.height) cost += 400;
      let hits = 0;
      for (const d of dots) if (d.x > p.x - thick && d.x < p.x + w + thick && d.y > p.y - thick + 3 && d.y < p.y + height + thick - 3) hits += d.w;
      for (const o of net.stations.values()) if (o.id !== s.id && o.x > p.x - 13 && o.x < p.x + w + 13 && o.y > p.y - 10 && o.y < p.y + height + 10) cost += 30;
      for (const o of taken) if (p.x < o.left + o.width + 3 && p.x + w + 3 > o.left && p.y < o.top + height && p.y + height > o.top) cost += 80;
      cost += hits * 3;
      if (cost < least) { least = cost; best = { left: p.x, top: p.y, width: w, clear: hits === 0 }; }
    });
    if (best) { out.set(s.id, best); taken.push(best); }
  }
  return out;
}
