// Sculpting: shapes are distance fields, blended softly like clay, then turned into a mesh with surface nets.
import * as THREE from 'three';

const len = Math.hypot, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/** A limb: a capsule whose thickness changes from one end to the other. */
export const limb = (a, b, r1, r2 = r1) => {
  const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2], l2 = bax * bax + bay * bay + baz * baz || 1e-9;
  const m = Math.max(r1, r2);
  return { d: (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], h = clamp((px * bax + py * bay + pz * baz) / l2, 0, 1); return len(px - bax * h, py - bay * h, pz - baz * h) - (r1 + (r2 - r1) * h); },
    box: [Math.min(a[0], b[0]) - m, Math.min(a[1], b[1]) - m, Math.min(a[2], b[2]) - m, Math.max(a[0], b[0]) + m, Math.max(a[1], b[1]) + m, Math.max(a[2], b[2]) + m] };
};
export const ball = (c, r) => limb(c, c, r);
export const egg = (c, r) => {
  const k = Math.min(...r);
  return { d: (x, y, z) => { const px = (x - c[0]) / r[0], py = (y - c[1]) / r[1], pz = (z - c[2]) / r[2], k0 = len(px, py, pz), k1 = len(px / r[0], py / r[1], pz / r[2]); return k0 < 1e-6 ? -k : (k0 * (k0 - 1)) / k1; },
    box: [c[0] - r[0], c[1] - r[1], c[2] - r[2], c[0] + r[0], c[1] + r[1], c[2] + r[2]] };
};
export const block = (c, s, r = 0.02) => ({
  d: (x, y, z) => { const qx = Math.abs(x - c[0]) - s[0] / 2 + r, qy = Math.abs(y - c[1]) - s[1] / 2 + r, qz = Math.abs(z - c[2]) - s[2] / 2 + r; return len(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; },
  box: [c[0] - s[0] / 2, c[1] - s[1] / 2, c[2] - s[2] / 2, c[0] + s[0] / 2, c[1] + s[1] / 2, c[2] + s[2] / 2] });
export const ring = (c, R, r, axis = 'z') => {
  const e = R + r;
  return { d: (x, y, z) => { const p = [x - c[0], y - c[1], z - c[2]], i = { x: 0, y: 1, z: 2 }[axis], o = [0, 1, 2].filter((k) => k !== i); return len(len(p[o[0]], p[o[1]]) - R, p[i]) - r; }, box: [c[0] - e, c[1] - e, c[2] - e, c[0] + e, c[1] + e, c[2] + e] };
};
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };
const hull = (list, grow = 0) => list.reduce((b, s) => [Math.min(b[0], s.box[0] - grow), Math.min(b[1], s.box[1] - grow), Math.min(b[2], s.box[2] - grow), Math.max(b[3], s.box[3] + grow), Math.max(b[4], s.box[4] + grow), Math.max(b[5], s.box[5] + grow)], [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
export const blend = (k, ...s) => { const l = s.flat().filter(Boolean); return { d: (x, y, z) => { let v = 1e9; for (const o of l) v = smin(v, o.d(x, y, z), k); return v; }, box: hull(l, k / 4) }; };
export const cut = (k, a, ...s) => { const l = s.flat().filter(Boolean); return { d: (x, y, z) => { let v = a.d(x, y, z); for (const o of l) v = -smin(-v, o.d(x, y, z), k); return v; }, box: a.box }; };
export const keep = (k, a, b) => ({ d: (x, y, z) => -smin(-a.d(x, y, z), -b.d(x, y, z), k), box: a.box });
/** Moves the surface in or out by f(x, y, z): folds, knitting, dents. */
export const bump = (a, f, grow = 0.02) => ({ d: (x, y, z) => a.d(x, y, z) - f(x, y, z), box: hull([a], grow) });
export const half = (axis, at, sign = 1) => { const i = { x: 0, y: 1, z: 2 }[axis]; return { d: (x, y, z) => sign * ([x, y, z][i] - at), box: [-9, -9, -9, 9, 9, 9] }; };

/** Where the surface is, coming from the front at (x, y). */
export const front = (shape, x, y, from = 0.4) => { let z = from; for (let i = 0; i < 90; i++) { const d = shape.d(x, y, z); if (d < 0.0004) break; z -= Math.max(0.0008, d * 0.7); if (z < -0.5) return 0; } return z; };

/** Naive surface nets: one vertex per crossed cell, normals from the field itself. */
export function sculpt(shape, cell = 0.012) {
  const b = shape.box, pad = cell * 2, o = [b[0] - pad, b[1] - pad, b[2] - pad];
  const n = [0, 1, 2].map((i) => Math.ceil((b[i + 3] + pad - o[i]) / cell) + 1), [nx, ny, nz] = n;
  const f = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  // Blocks far from the surface get one value for all their points.
  const S = 5, reach = cell * 5.6;
  for (let k = 0; k < nz; k += S) for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) {
    const mid = shape.d(o[0] + (i + 2) * cell, o[1] + (j + 2) * cell, o[2] + (k + 2) * cell), far = Math.abs(mid) > reach;
    for (let c = k; c < Math.min(k + S, nz); c++) for (let b2 = j; b2 < Math.min(j + S, ny); b2++) for (let a = i; a < Math.min(i + S, nx); a++) f[at(a, b2, c)] = far ? mid : shape.d(o[0] + a * cell, o[1] + b2 * cell, o[2] + c * cell);
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  const edges = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => f[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]);
    let mask = 0; for (let c = 0; c < 8; c++) if (v[c] < 0) mask |= 1 << c;
    if (mask === 0 || mask === 255) continue;
    let x = 0, y = 0, z = 0, m = 0;
    for (const [p, q] of edges) { if ((v[p] < 0) === (v[q] < 0)) continue; const t = v[p] / (v[p] - v[q]); x += (p & 1) + t * ((q & 1) - (p & 1)); y += ((p >> 1) & 1) + t * (((q >> 1) & 1) - ((p >> 1) & 1)); z += (p >> 2) + t * ((q >> 2) - (p >> 2)); m++; }
    id[at(i, j, k)] = pos.length / 3; pos.push(o[0] + (i + x / m) * cell, o[1] + (j + y / m) * cell, o[2] + (k + z / m) * cell);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const inside = f[at(i, j, k)] < 0;
    const quad = (a, b2, c, d) => { if (a < 0 || b2 < 0 || c < 0 || d < 0) return; if (inside) idx.push(a, b2, c, a, c, d); else idx.push(a, c, b2, a, d, c); };
    if (inside !== f[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)]);
    if (inside !== f[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)]);
    if (inside !== f[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)]);
  }
  const nor = new Float32Array(pos.length), e = cell * 0.5;
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], gx = shape.d(x + e, y, z) - shape.d(x - e, y, z), gy = shape.d(x, y + e, z) - shape.d(x, y - e, z), gz = shape.d(x, y, z + e) - shape.d(x, y, z - e), l = len(gx, gy, gz) || 1;
    nor[i] = gx / l; nor[i + 1] = gy / l; nor[i + 2] = gz / l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}
