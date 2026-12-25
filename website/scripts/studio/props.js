// Sets and things: tiles, plates, parcels, vehicles, streets.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ball, block, blend, bump, cut, egg, half, keep, limb, ring, sculpt } from './sdf.js';
import { C, mat } from './look.js';

let seed = 7;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const reseed = (n) => { seed = n; };
export const add = (parent, geo, material, p = [0, 0, 0], r = [0, 0, 0]) => { const m = new THREE.Mesh(geo, material); m.position.set(...p); m.rotation.set(...r); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
export const clay = (parent, shape, material, cell = 0.012) => add(parent, sculpt(shape, cell), material);
export const box = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const group = (parent, p = [0, 0, 0], ry = 0) => { const g = new THREE.Group(); g.position.set(...p); g.rotation.y = ry; parent.add(g); return g; };
/** Glazed tiles set by hand: each sits a hair off its neighbours. */
export function tiles(parent, { w, h, size = 0.3, at = [0, 0, 0], turn = [0, 0, 0], color = C.tile, grout = '#aebbb5', band = null, kind = 'glaze', aspect = 1, offset = 0, vary = 0.05 }) {
  const g = new THREE.Group(); g.position.set(...at); g.rotation.set(...turn); parent.add(g);
  const sw = size * aspect, nx = Math.ceil(w / sw), ny = Math.ceil(h / size), gap = 0.012, m = new THREE.InstancedMesh(box(sw - gap, size - gap, 0.05, 0.016), mat('#ffffff', kind), nx * ny), o = new THREE.Object3D(), c = new THREE.Color();
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    o.position.set((i + 0.5 - nx / 2) * sw + (j % 2) * offset * sw, (j + 0.5 - ny / 2) * size, 0.006 * (rnd() - 0.5)); o.rotation.set((rnd() - 0.5) * 0.012, (rnd() - 0.5) * 0.012, 0); o.updateMatrix(); m.setMatrixAt(j * nx + i, o.matrix);
    c.set((band && band(i, j, nx, ny)) || color); const v = 1 + (rnd() - 0.5) * vary * 2; c.multiplyScalar(v); m.setColorAt(j * nx + i, c);
  }
  m.castShadow = m.receiveShadow = true; g.add(m); add(g, new THREE.PlaneGeometry(w * 1.02, h * 1.02), mat(grout, 'paper'), [0, 0, 0.004]); return g;
}
export const floor = (parent, o) => tiles(parent, { ...o, turn: [-Math.PI / 2, 0, 0] });
export const ground = (parent, color = '#cfc6b6', y = 0, s = 40, kind = 'paper') => add(parent, new THREE.PlaneGeometry(s, s), mat(color, kind), [0, y, 0], [-Math.PI / 2, 0, 0]);

/** The parcel: card, one strip of mango tape, and a round seal. The dot of every picture. */
export function parcel(parent, { w = 0.3, h = 0.22, d = 0.24, p = [0, 0, 0], ry = 0, rx = 0, rz = 0, tape = C.mango, color = C.card, seal = C.aubergine, wrap = false } = {}) {
  const g = new THREE.Group(); g.position.set(p[0], p[1] + h / 2, p[2]); g.rotation.set(rx, ry, rz); parent.add(g);
  add(g, box(w, h, d, 0.012), mat(color, 'paper'));
  add(g, box(0.055, h + 0.006, d + 0.006, 0.004), mat(tape, 'plain', { roughness: 0.35, clearcoat: 0.4 }));
  if (wrap) add(g, box(w + 0.006, 0.05, d + 0.006, 0.004), mat(tape, 'plain', { roughness: 0.35, clearcoat: 0.4 }));
  const s = new THREE.CylinderGeometry(0.036, 0.036, 0.012, 32); add(g, s, mat(seal, 'enamel'), [0, h / 2 + 0.004, 0]); add(g, s, mat(seal, 'enamel'), [0, 0.02, d / 2 + 0.004], [Math.PI / 2, 0, 0]);
  add(g, box(w * 0.26, h * 0.3, 0.004, 0.003), mat('#fbfaf5', 'paper'), [w * 0.3, -h * 0.1, d / 2 + 0.003]);
  return g;
}
export function pouch(parent, { p = [0, 0, 0], ry = 0, rx = 0, color = C.white, s = 1, seal = C.aubergine } = {}) {
  const g = group(parent, p, ry); g.rotation.x = rx; g.scale.setScalar(s);
  clay(g, bump(blend(0.05, block([0, 0.17, 0], [0.27, 0.33, 0.07], 0.034), egg([0, 0.15, 0], [0.12, 0.14, 0.055])), (x, y, z) => 0.0035 * Math.sin(x * 46 + y * 22) * Math.cos(y * 40 + x * 9)), mat(color, 'plain', { roughness: 0.4, clearcoat: 0.3 }), 0.009);
  clay(g, blend(0.01, block([0, 0.338, 0], [0.262, 0.04, 0.02], 0.006)), mat(color, 'plain', { roughness: 0.4 }), 0.008); add(g, new THREE.CylinderGeometry(0.034, 0.034, 0.012, 28), mat(seal, 'enamel'), [0, 0.18, 0.06], [Math.PI / 2, 0, 0]); return g;
}
/** An enamel plate with four screws and a line running through it; stations have no words here. */
export function plate(parent, { w = 1.6, h = 0.5, p = [0, 0, 0], ry = 0, color = C.white, line = C.aubergine, rings = 3, stop = 1 } = {}) {
  const g = group(parent, p, ry); add(g, box(w, h, 0.03, 0.05), mat(color, 'enamel'));
  add(g, box(w - 0.12, h * 0.13, 0.012, 0.006), mat(line, 'enamel'), [0, 0, 0.018]);
  for (let i = 0; i < rings; i++) { const x = (i - (rings - 1) / 2) * ((w - 0.5) / Math.max(1, rings - 1)); add(g, new THREE.CylinderGeometry(h * 0.17, h * 0.17, 0.02, 36), mat(C.ink, 'enamel'), [x, 0, 0.022], [Math.PI / 2, 0, 0]); add(g, new THREE.CylinderGeometry(h * 0.115, h * 0.115, 0.024, 36), mat(i === stop ? C.mango : C.white, 'enamel'), [x, 0, 0.024], [Math.PI / 2, 0, 0]); }
  for (const x of [-1, 1]) for (const y of [-1, 1]) { add(g, new THREE.SphereGeometry(0.017, 16, 10), mat(C.steel, 'metal'), [x * (w / 2 - 0.055), y * (h / 2 - 0.055), 0.014]); }
  return g;
}
export function strap(parent, p = [0, 0, 0], color = C.mango, swing = 0) {
  const g = group(parent, p); g.rotation.z = swing; add(g, box(0.035, 0.24, 0.012, 0.004), mat('#d8d2c6', 'cloth'), [0, -0.12, 0]);
  clay(g, cut(0.012, blend(0.02, limb([-0.05, -0.3, 0], [0.05, -0.3, 0], 0.05), limb([-0.062, -0.35, 0], [0.062, -0.35, 0], 0.03)), block([0, -0.318, 0], [0.12, 0.062, 0.2], 0.026)), mat(color, 'enamel'), 0.007).scale.z = 0.55; return g;
}
export const rail = (parent, a, b, r = 0.018, color = C.steel) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = add(parent, new THREE.CylinderGeometry(r, r, A.distanceTo(B), 20), mat(color, 'metal')); m.position.copy(A).lerp(B, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return m; };
export function lampPost(parent, p, h = 2.6) { const g = group(parent, p); rail(g, [0, 0, 0], [0, h, 0], 0.03, '#4a4450'); clay(g, limb([0, h, 0], [0, h + 0.1, 0], 0.1, 0.06), mat('#fff1c9', 'glaze', { emissive: '#ffcf7a', emissiveIntensity: 0.5 })); return g; }
export function tree(parent, p, s = 1, color = '#6f8f4a') { const g = group(parent, p); g.scale.setScalar(s); clay(g, blend(0.05, limb([0, 0, 0], [0.03, 0.9, 0], 0.075, 0.055), limb([0.03, 0.8, 0], [0.25, 1.2, 0.05], 0.045, 0.03), limb([0.03, 0.8, 0], [-0.2, 1.2, -0.06], 0.045, 0.03)), mat('#7a5a44', 'clay'), 0.02); clay(g, bump(blend(0.12, egg([0, 1.55, 0], [0.55, 0.42, 0.5]), egg([0.36, 1.32, 0.12], [0.34, 0.27, 0.32]), egg([-0.36, 1.36, -0.05], [0.35, 0.28, 0.33])), (x, y, z) => 0.035 * Math.sin(x * 19) * Math.sin(y * 19) * Math.sin(z * 19 + 1), 0.05), mat(color, 'clay'), 0.026); return g; }
export function pot(parent, p, s = 1, leaf = '#6f8f4a') { const g = group(parent, p); g.scale.setScalar(s); clay(g, cut(0.01, limb([0, 0.06, 0], [0, 0.22, 0], 0.09, 0.125), half('y', 0.0, 1), half('y', 0.27, -1)), mat(C.brick, 'clay')); clay(g, blend(0.01, ...Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, r = 0.1 + (i % 4) * 0.045; return limb([0, 0.24, 0], [Math.cos(a) * r, 0.44 + (i % 5) * 0.06, Math.sin(a) * r], 0.03, 0.022); })), mat(leaf, 'clay')); return g; }

/** A block of flats: balconies, shutters, air units, washing, tanks and dishes on the roof. */
export function building(parent, { p = [0, 0, 0], ry = 0, w = 2, floors = 4, d = 1.6, color = C.sand, shop = null, laundry = true } = {}) {
  const g = group(parent, p, ry), fh = 0.72, h = floors * fh + (shop ? 0.95 : 0.2), base = shop ? 0.95 : 0.2, wall = mat(color, 'clay'), trim = mat(new THREE.Color(color).multiplyScalar(0.8), 'clay');
  add(g, box(w, h, d, 0.03), wall, [0, h / 2, 0]); add(g, box(w + 0.06, 0.07, d + 0.06, 0.02), trim, [0, h, 0]);
  const cols = Math.max(2, Math.round(w / 0.62)), shutter = mat(['#4d7a6b', '#7b5a43', '#5e7c93', '#8d6a4e'][Math.floor(rnd() * 4)], 'plain'), glass = mat('#50606e', 'glaze', { roughness: 0.1 });
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    const x = (c + 0.5 - cols / 2) * (w / cols), y = base + f * fh + 0.38, k = rnd();
    add(g, box(0.27, 0.4, 0.03, 0.01), glass, [x, y, d / 2 + 0.003]); add(g, box(0.31, 0.035, 0.05, 0.01), trim, [x, y - 0.21, d / 2 + 0.02]);
    for (const s of [-1, 1]) if (k < 0.78) add(g, box(0.135, 0.4, 0.018, 0.006), shutter, [x + s * (k < 0.4 ? 0.2 : 0.068), y, d / 2 + 0.024], [0, k < 0.4 ? s * -0.3 : 0, 0]);
    if (k > 0.55) { add(g, box(0.46, 0.035, 0.24, 0.012), trim, [x, y - 0.24, d / 2 + 0.12]); for (let i = 0; i < 7; i++) add(g, box(0.014, 0.17, 0.014, 0.004), mat('#5a4f58', 'metal'), [x - 0.21 + i * 0.07, y - 0.14, d / 2 + 0.23]); add(g, box(0.46, 0.018, 0.022, 0.006), mat('#5a4f58', 'metal'), [x, y - 0.05, d / 2 + 0.23]);
      if (laundry && rnd() > 0.4) for (let i = 0; i < 3; i++) add(g, box(0.1, 0.13 + rnd() * 0.07, 0.008, 0.003), mat([C.white, C.sky, C.mango, C.rose, C.pistachio][Math.floor(rnd() * 5)], 'cloth'), [x - 0.13 + i * 0.13, y - 0.14, d / 2 + 0.25]); }
    else if (k < 0.18) add(g, box(0.19, 0.13, 0.12, 0.012), mat('#e3e2dc', 'plain'), [x, y - 0.3, d / 2 + 0.06]);
  }
  add(g, new THREE.CylinderGeometry(0.15, 0.16, 0.3, 28), mat('#8a9aa5', 'plain'), [w * 0.24, h + 0.2, -d * 0.15]);
  const dish = add(g, new THREE.SphereGeometry(0.15, 24, 12, 0, Math.PI * 2, 0, 0.9), mat('#e9e7e0', 'plain', { side: THREE.DoubleSide }), [-w * 0.24, h + 0.2, 0], [2.3, 0, 0.3]); dish.scale.y = 0.6; rail(g, [-w * 0.24, h, 0], [-w * 0.24, h + 0.2, 0], 0.012, '#77727a');
  if (shop) { add(g, box(w - 0.22, 0.68, 0.05, 0.02), mat('#43313d', 'plain'), [0, 0.4, d / 2]); add(g, box(w - 0.1, 0.17, 0.06, 0.02), mat(shop, 'enamel'), [0, 0.86, d / 2 + 0.03]); awning(g, [0, 0.74, d / 2 + 0.02], w - 0.14, shop); }
  return g;
}
export function awning(parent, p, w, color, depth = 0.42) { const g = group(parent, p), n = Math.max(4, Math.round(w / 0.17)); for (let i = 0; i < n; i++) { const m = mat(i % 2 ? C.white : color, 'cloth'); add(g, box(w / n - 0.004, 0.018, depth, 0.006), m, [(i + 0.5 - n / 2) * (w / n), -0.06, depth / 2 - 0.02], [0.38, 0, 0]); add(g, box(w / n - 0.004, 0.075, 0.014, 0.006), m, [(i + 0.5 - n / 2) * (w / n), -0.175, depth - 0.05]); } return g; }

/** The microbus everyone knows by shape: tall, blunt, a coloured waist, a roof rack. */
export function microbus(parent, { p = [0, 0, 0], ry = 0, color = C.white, belt = C.aubergine, rack = true, open = false, s = 1 } = {}) {
  const g = group(parent, p, ry); g.scale.setScalar(s);
  const body = mat(color, 'enamel'), glass = mat('#3c4a57', 'glaze', { roughness: 0.05, metalness: 0.1 }), dark = mat('#2c2730', 'rubber');
  const shell = cut(0.03, blend(0.12, block([0, 0.72, -0.12], [0.98, 1.02, 2.5], 0.16), block([0, 0.5, 0.98], [0.95, 0.5, 0.75], 0.16)), ...[[0.8, 1], [0.8, -1], [-0.82, 1], [-0.82, -1]].map(([z, x]) => limb([x * 0.36, 0.24, z], [x * 0.6, 0.24, z], 0.235)), ...(open ? [block([0.5, 0.67, 0.12], [0.36, 0.86, 0.74], 0.05)] : []));
  clay(g, shell, body, 0.022);
  clay(g, keep(0.004, { ...shell, d: (x, y, z) => shell.d(x, y, z) - 0.006 }, block([0, 0.55, 0], [2, 0.13, 4], 0.004)), mat(belt, 'enamel'), 0.017);
  add(g, box(0.8, 0.4, 0.03, 0.05), glass, [0, 0.96, 1.1], [-0.42, 0, 0]); add(g, box(0.8, 0.32, 0.03, 0.05), glass, [0, 0.98, -1.365]);
  for (const x of [-1, 1]) { for (const [z, w] of [[0.62, 0.36], [0.12, 0.5], [-0.42, 0.44], [-0.94, 0.44]]) if (!(open && x === 1 && z === 0.12)) add(g, box(0.025, 0.34, w, 0.05), glass, [x * 0.487, 0.97, z]); add(g, box(0.1, 0.13, 0.05, 0.02), dark, [x * 0.57, 0.86, 0.92]); add(g, new THREE.CylinderGeometry(0.075, 0.075, 0.03, 28), mat('#fff4d6', 'glaze', { emissive: '#ffe2a0', emissiveIntensity: 0.35 }), [x * 0.33, 0.5, 1.352], [Math.PI / 2, 0, 0]); add(g, box(0.1, 0.12, 0.02, 0.01), mat('#c93b34', 'glaze'), [x * 0.4, 0.5, -1.37]);
    for (const z of [0.8, -0.82]) { add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.15, 36), dark, [x * 0.42, 0.2, z], [0, 0, Math.PI / 2]); add(g, new THREE.CylinderGeometry(0.105, 0.105, 0.16, 28), mat(C.steel, 'metal'), [x * 0.422, 0.2, z], [0, 0, Math.PI / 2]); } }
  add(g, box(0.86, 0.1, 0.1, 0.04), dark, [0, 0.3, 1.33]); add(g, box(0.4, 0.075, 0.02, 0.01), dark, [0, 0.5, 1.352]);
  if (open) { add(g, box(0.03, 0.8, 0.72, 0.04), body, [0.545, 0.68, -0.62]); add(g, box(0.6, 0.07, 0.36, 0.03), mat(C.brick, 'cloth'), [0.05, 0.56, -0.04]); add(g, box(0.6, 0.4, 0.07, 0.03), mat(C.brick, 'cloth'), [0.05, 0.75, -0.22]); }
  if (rack) { for (const x of [-0.36, 0.36]) rail(g, [x, 1.32, -1.1], [x, 1.32, 0.5], 0.014); for (const z of [-1.1, -0.57, -0.04, 0.5]) rail(g, [-0.36, 1.32, z], [0.36, 1.32, z], 0.012); for (const x of [-0.36, 0.36]) for (const z of [-1.0, 0.4]) rail(g, [x, 1.2, z], [x, 1.32, z], 0.012); }
  return g;
}
/** A metro car seen from outside, long along z. */
export function metro(parent, { p = [0, 0, 0], ry = 0, belt = C.aubergine, cars = 1, front = true, s = 1, lit = false } = {}) {
  const g = group(parent, p, ry); g.scale.setScalar(s); const body = mat('#e9edec', 'enamel'), glass = mat(lit ? '#ffe3a8' : '#36424e', 'glaze', { roughness: 0.06, ...(lit ? { emissive: '#ffcf7a', emissiveIntensity: 0.7 } : {}) }), dark = mat('#2c2730', 'rubber');
  for (let c = 0; c < cars; c++) { const z = -c * 5.1; const lead = front && c === 0;
    clay(g, lead ? blend(0.1, block([0, 1.0, z - 0.1], [1.4, 1.62, 4.7], 0.17), block([0, 0.86, z + 2.2], [1.3, 1.24, 0.5], 0.22)) : block([0, 1.0, z], [1.4, 1.62, 4.95], 0.12), body, 0.045);
    add(g, box(1.42, 0.2, 4.6, 0.02), mat(belt, 'enamel'), [0, 0.6, z - 0.1]); add(g, box(1.2, 0.3, 4.4, 0.03), dark, [0, 0.14, z - 0.1]); add(g, box(1.0, 0.09, 4.3, 0.03), mat('#c3cccd', 'plain'), [0, 1.84, z - 0.1]);
    for (const x of [-1, 1]) for (let i = 0; i < 7; i++) { const zz = z + 1.75 - i * 0.62, door = i % 3 === 1; if (door) { for (const o of [-0.115, 0.115]) { add(g, box(0.03, 1.22, 0.215, 0.02), mat(belt, 'enamel'), [x * 0.697, 0.93, zz + o]); add(g, box(0.034, 0.5, 0.13, 0.03), glass, [x * 0.7, 1.2, zz + o]); } } else add(g, box(0.03, 0.5, 0.48, 0.07), glass, [x * 0.697, 1.22, zz]); }
    if (lead) { add(g, box(1.06, 0.55, 0.05, 0.1), glass, [0, 1.2, z + 2.42], [-0.12, 0, 0]); add(g, box(1.28, 0.2, 0.04, 0.03), mat(belt, 'enamel'), [0, 0.6, z + 2.445]); for (const x of [-0.42, 0.42]) add(g, new THREE.CylinderGeometry(0.075, 0.075, 0.04, 28), mat('#fff4d6', 'glaze', { emissive: '#ffe2a0', emissiveIntensity: 0.9 }), [x, 0.8, z + 2.45], [Math.PI / 2, 0, 0]); } }
  return g;
}
export function bus(parent, { p = [0, 0, 0], ry = 0, color = C.sky, s = 1 } = {}) {
  const g = group(parent, p, ry); g.scale.setScalar(s); const glass = mat('#36424e', 'glaze', { roughness: 0.06 }), dark = mat('#2c2730', 'rubber');
  clay(g, cut(0.03, block([0, 0.93, 0], [1.2, 1.4, 4.2], 0.14), ...[[1.3, 1], [1.3, -1], [-1.25, 1], [-1.25, -1]].map(([z, x]) => limb([x * 0.45, 0.28, z], [x * 0.8, 0.28, z], 0.28))), mat(color, 'enamel'), 0.034); add(g, box(1.215, 0.12, 4.1, 0.02), mat(C.white, 'enamel'), [0, 0.66, 0]);
  for (const x of [-1, 1]) { for (let i = 0; i < 6; i++) add(g, box(0.03, i === 5 && x > 0 ? 0.95 : 0.46, 0.54, 0.05), glass, [x * 0.596, i === 5 && x > 0 ? 0.92 : 1.16, -1.62 + i * 0.64]); for (const z of [1.3, -1.25]) { add(g, new THREE.CylinderGeometry(0.24, 0.24, 0.17, 36), dark, [x * 0.5, 0.24, z], [0, 0, Math.PI / 2]); add(g, new THREE.CylinderGeometry(0.12, 0.12, 0.18, 28), mat(C.steel, 'metal'), [x * 0.503, 0.24, z], [0, 0, Math.PI / 2]); } add(g, new THREE.CylinderGeometry(0.07, 0.07, 0.03, 24), mat('#fff4d6', 'glaze', { emissive: '#ffe2a0', emissiveIntensity: 0.4 }), [x * 0.42, 0.48, 2.1], [Math.PI / 2, 0, 0]); }
  add(g, box(1.02, 0.66, 0.04, 0.07), glass, [0, 1.12, 2.095]); add(g, box(0.8, 0.13, 0.03, 0.02), mat(C.mango, 'enamel'), [0, 1.54, 2.1]); return g;
}
export function turnstile(parent, p, ry = 0, color = C.aubergine) { const g = group(parent, p, ry); add(g, box(0.24, 0.95, 0.9, 0.06), mat('#d9dedd', 'enamel'), [0, 0.475, 0]); add(g, box(0.25, 0.06, 0.92, 0.03), mat(color, 'enamel'), [0, 0.965, 0]); add(g, box(0.12, 0.02, 0.16, 0.008), mat(C.mango, 'glaze'), [0, 1.0, 0.27]); clay(g, limb([0.12, 0.74, 0], [0.19, 0.74, 0], 0.06), mat(C.steel, 'metal')); for (const a of [0.2, 2.3, 4.4]) rail(g, [0.17, 0.74, 0], [0.17 + 0.42 * Math.max(0.35, Math.cos(a)), 0.74 + Math.sin(a) * 0.42, Math.sin(a + 1) * 0.1], 0.02); return g; }
export function bench(parent, p, ry = 0, w = 1.4, color = C.sky) { const g = group(parent, p, ry); for (let i = 0; i < 4; i++) add(g, box(w, 0.035, 0.085, 0.012), mat(color, 'enamel'), [0, 0.42, -0.14 + i * 0.1]); for (let i = 0; i < 3; i++) add(g, box(w, 0.085, 0.03, 0.012), mat(color, 'enamel'), [0, 0.55 + i * 0.1, -0.2]); for (const x of [-1, 1]) { add(g, box(0.05, 0.42, 0.36, 0.015), mat('#4a4450', 'metal'), [x * (w / 2 - 0.12), 0.2, 0]); } return g; }
export function shelf(parent, { p = [0, 0, 0], ry = 0, w = 1.6, h = 1.7, rows = 4, color = '#b98a5c', fill = 1 } = {}) { const g = group(parent, p, ry), m = mat(color, 'plain'); for (const x of [-1, 1]) add(g, box(0.05, h, 0.36, 0.012), m, [x * w / 2, h / 2, 0]); add(g, box(w, h, 0.02, 0.005), mat(new THREE.Color(color).multiplyScalar(0.8), 'plain'), [0, h / 2, -0.17]); for (let r = 0; r <= rows; r++) { const y = 0.05 + (r * (h - 0.08)) / rows; add(g, box(w, 0.035, 0.36, 0.01), m, [0, y, 0]); if (r < rows && fill) { let x = -w / 2 + 0.08; while (x < w / 2 - 0.22) { const bw = 0.16 + rnd() * 0.16, bh = 0.12 + rnd() * ((h / rows) * 0.5 - 0.05); if (rnd() < fill) parcel(g, { w: bw, h: bh, d: 0.24, p: [x + bw / 2, y + 0.018, 0.02], ry: (rnd() - 0.5) * 0.12, tape: [C.mango, C.sky, C.pistachio, C.aubergine][Math.floor(rnd() * 4)], color: ['#c8965a', '#d6a972', '#b98247'][Math.floor(rnd() * 3)] }); x += bw + 0.035; } } } return g; }
export function phone(parent, { p = [0, 0, 0], r = [0, 0, 0], s = 1, screen = 'track' } = {}) {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.set(...r); g.scale.setScalar(s); parent.add(g); add(g, box(0.34, 0.7, 0.036, 0.045), mat('#2b2430', 'enamel')); add(g, box(0.315, 0.672, 0.004, 0.002), mat('#fbf7ef', 'glaze', { emissive: '#fbf7ef', emissiveIntensity: 0.25 }), [0, 0, 0.0185]);
  const z = 0.0225, line = (x, y, w, h, c) => add(g, box(w, h, 0.004, 0.0019), mat(c, 'plain'), [x, y, z]), dot = (x, y, rr, c, zz = z) => add(g, new THREE.CylinderGeometry(rr, rr, 0.005, 28), mat(c, 'plain'), [x, y, zz], [Math.PI / 2, 0, 0]);
  if (screen === 'track') { line(-0.07, 0.1, 0.026, 0.36, C.aubergine); line(0.0, -0.08, 0.166, 0.026, C.aubergine); line(0.07, -0.17, 0.026, 0.2, C.aubergine); for (const [x, y, on] of [[-0.07, 0.27, 0], [-0.07, 0.1, 0], [0.07, -0.26, 0]]) { dot(x, y, 0.027, C.ink, z + 0.001); dot(x, y, 0.017, C.white, z + 0.002); void on; } dot(0.0, -0.08, 0.033, C.ink, z + 0.001); dot(0.0, -0.08, 0.024, C.mango, z + 0.002); }
  else { line(0, 0.2, 0.24, 0.13, C.mango); line(0, 0.04, 0.24, 0.1, C.sky); line(0, -0.1, 0.24, 0.1, C.pistachio); line(0, -0.24, 0.24, 0.07, C.aubergine); }
  return g;
}
export { ball, block, blend, bump, cut, egg, half, keep, limb, ring, sculpt };
