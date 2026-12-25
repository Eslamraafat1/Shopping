/**
 * One hand, described by its bones. The outline is the edge of soft shapes laid along those bones,
 * so any sign can turn into any other without a drawn in-between. Used on the server and in the browser.
 */
export type Pose = Record<Joint, number>;
/** For each finger: angle, length out (0 is folded into the palm). Then the thumb and the lean of the whole hand. */
const joints = ['a1', 'l1', 'a2', 'l2', 'a3', 'l3', 'a4', 'l4', 'at', 'lt', 'lean'] as const;
export type Joint = (typeof joints)[number];
const pose = (...v: number[]): Pose => Object.fromEntries(joints.map((j, i) => [j, v[i]!])) as Pose;
export const signs: Pose[] = [
  pose(-13, 1, -3, 1, 7, 1, 19, 1, -52, 1, 0), // open palm: stop, I'm getting on
  pose(-4, 1, 0, 0, 6, 0, 12, 0, -20, 0.55, -8), // one finger: straight ahead
  pose(-8, 0, -2, 0, 5, 0, 12, 0, -12, 1.12, 6), // thumb: all good
  pose(-15, 1, 9, 1, 8, 0, 14, 0, -14, 0.5, 4), // two fingers
];
const roots = [[74, 128], [100, 120], [126, 125], [149, 138]] as const, reach = [92, 104, 95, 74], fat = [15, 15.5, 15, 13];
type Bone = [number, number, number, number, number, number];
const rad = Math.PI / 180;
function bones(p: Pose): Bone[] {
  const out: Bone[] = [[82, 158, 138, 162, 32, 30], [92, 190, 132, 192, 29, 28], [112, 215, 114, 292, 27, 31]];
  roots.forEach(([x, y], i) => { const a = p[joints[i * 2]!] * rad, l = reach[i]! * p[joints[i * 2 + 1]!]; out.push([x, y + 14, x + Math.sin(a) * l, y - Math.cos(a) * l, fat[i]! + 1.5, fat[i]! - (p[joints[i * 2 + 1]!] > 0.3 ? 2 : 0)]); });
  const a = p.at * rad, l = 88 * p.lt; out.push([70, 188, 60 + Math.sin(a) * l * 0.55, 172 - Math.cos(a) * l * 0.5, 20, 16], [60 + Math.sin(a) * l * 0.55, 172 - Math.cos(a) * l * 0.5, 60 + Math.sin(a * 0.72) * l, 172 - Math.cos(a * 0.72) * l, 16, 13.5]);
  return out;
}
const soft = (a: number, b: number, k: number): number => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function field(b: Bone[], x: number, y: number): number { let v = 1e9; for (const [ax, ay, bx, by, r1, r2] of b) { const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 1e-6))), d = Math.hypot(x - ax - dx * t, y - ay - dy * t) - (r1 + (r2 - r1) * t); v = soft(v, d, 9); } return v; }

const S = 6, W = 40, H = 52, X0 = -20, Y0 = -8;
/** Walks the edge of the field once and returns a smooth closed path. */
export function outline(p: Pose): string {
  const b = bones(p), f = new Float32Array((W + 1) * (H + 1)); for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) f[j * (W + 1) + i] = field(b, X0 + i * S, Y0 + j * S);
  const at = (i: number, j: number) => (i < 0 || j < 0 || i > W || j > H ? 1 : f[j * (W + 1) + i]!), next = new Map<string, [string, number, number]>();
  const cross = (i1: number, j1: number, i2: number, j2: number): [string, number, number] => { const a = at(i1, j1), c = at(i2, j2), t = a / (a - c); return [`${Math.min(i1, i2)},${Math.min(j1, j2)},${i1 === i2 ? 'v' : 'h'}`, X0 + (i1 + (i2 - i1) * t) * S, Y0 + (j1 + (j2 - j1) * t) * S]; };
  let first = '';
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const, s = c.map(([x, y]) => at(x, y) < 0), ins: [string, number, number][] = [], outs: [string, number, number][] = [];
    for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; if (s[k] !== s[n]) (s[k] ? outs : ins).push(cross(c[k]![0], c[k]![1], c[n]![0], c[n]![1])); }
    ins.forEach((e, k) => { const o = outs[k]; if (o) { next.set(e[0], o); if (!first) first = e[0]; } });
  }
  const pts: [number, number][] = []; let k = first; for (let n = 0; n < 900; n++) { const o = next.get(k); if (!o) break; pts.push([o[1], o[2]]); k = o[0]; if (k === first) break; }
  const r = (x: number) => Math.round(x * 10) / 10, m = pts.length; if (m < 3) return '';
  const mid = (i: number): [number, number] => [(pts[i % m]![0] + pts[(i + 1) % m]![0]) / 2, (pts[i % m]![1] + pts[(i + 1) % m]![1]) / 2]; let d = `M${mid(0).map(r).join(' ')}`; for (let i = 1; i <= m; i++) d += `Q${pts[i % m]!.map(r).join(' ')} ${mid(i).map(r).join(' ')}`; return `${d}Z`;
}
/** Folded fingers lie over the palm as short rounded strokes; open ones leave two creases in the hand. */
export const folds = (p: Pose): { d: string; o: number }[] => roots.map(([x, y], i) => ({ d: `M${x - 1} ${y + 6}q${i === 0 ? 1 : 3} 26 ${-3 + i} 40`, o: Math.max(0, 1 - p[joints[i * 2 + 1]!] * 1.6) }));
