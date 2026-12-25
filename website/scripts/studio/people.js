// Clay commuters: about four and a half heads tall, soft joints, calm faces, everyday clothes.
import * as THREE from 'three';
import { ball, block, blend, bump, cut, egg, front, half, keep, limb, ring, sculpt } from './sdf.js';
import { C, mat } from './look.js';

const V = (a) => new THREE.Vector3(...a), arr = (v) => [v.x, v.y, v.z], mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
export const skin = { light: '#e9b993', wheat: '#cf9668', tan: '#b57a4e', brown: '#8a5636', deep: '#5e3a28' };
const hairs = { black: '#241a1c', brown: '#4a2f25', grey: '#a7a29c', white: '#dcd8d0', henna: '#7b3a22' };
/** Two bones and a target: the joint bends towards `hint`. */
function bend(a, b, l1, l2, hint) {
  const A = V(a), B = V(b), d = B.clone().sub(A), L = Math.min(d.length(), (l1 + l2) * 0.999), u = d.clone().normalize();
  const x = (L * L + l1 * l1 - l2 * l2) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), s = V(hint).sub(u.clone().multiplyScalar(V(hint).dot(u))).normalize();
  return [arr(A.clone().addScaledVector(u, x).addScaledVector(s, h)), arr(A.clone().addScaledVector(u, L))];
}
const rotY = (p, a, o = [0, 0]) => { const x = p[0] - o[0], z = p[2] - o[1], c = Math.cos(a), s = Math.sin(a); return [x * c + z * s + o[0], p[1], -x * s + z * c + o[1]]; };

/**
 * pose: hips height, lean, hands {l, r}, feet {l, r}, turn (head), tilt (head), sit.
 * wear: top, topColor, sleeve, bottom (trousers|skirt|dress|galabeya|shorts), bottomColor, shoes, scarf (hijab colour), cap, hair, hairColor, beard, glasses, bag {kind, color}, vest, apron.
 */
export function person({ tone = 'wheat', wear = {}, pose = {}, build = 1, cell = 0.012, face = true } = {}) {
  const w = { topColor: C.sky, bottom: 'trousers', bottomColor: C.navy, shoes: C.charcoal, hair: 'short', hairColor: 'black', sleeve: 'long', ...wear }, p = { hip: 0.78, lean: [0, 0], turn: 0, tilt: 0, nod: 0, ...pose };
  const g = new THREE.Group(), put = (shape, material, c = cell) => { const m = new THREE.Mesh(sculpt(shape, c), material); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const s = mat(skin[tone] ?? tone, 'clay', { roughness: 0.55, sheen: 0.35, sheenColor: new THREE.Color('#ff9c80'), sheenRoughness: 0.5 }), B = build;
  const hip = [p.lean[0] * 0.15, p.hip, p.lean[1] * 0.15], chest = [p.lean[0], p.hip + 0.37, p.lean[1]], neck = [p.lean[0] * 1.15, p.hip + 0.53, p.lean[1] * 1.2], head = [neck[0] + (p.headShift?.[0] ?? 0), neck[1] + 0.235, neck[2] + 0.02 + (p.headShift?.[1] ?? 0)];
  const sh = { l: [chest[0] + 0.165 * B, chest[1] + 0.075, chest[2]], r: [chest[0] - 0.165 * B, chest[1] + 0.075, chest[2]] };
  const hands = { l: [0.25, p.hip - 0.08, 0.05], r: [-0.25, p.hip - 0.08, 0.05], ...p.hands }, feet = { l: [0.1, 0.05, 0.03], r: [-0.1, 0.05, 0.03], ...p.feet };
  const arm = (k) => { const side = k === 'l' ? 1 : -1; return bend(sh[k], hands[k], 0.27, 0.25, p.elbow?.[k] ?? [side * 0.7, -0.5, -0.5]); };
  const [el, hl] = arm('l'), [er, hr] = arm('r');
  const leg = (k) => { const side = k === 'l' ? 1 : -1, o = [hip[0] + side * 0.085 * B, hip[1] - 0.02, hip[2]]; const to = [feet[k][0], feet[k][1] + 0.05, feet[k][2] - 0.02], far = Math.hypot(o[0] - to[0], o[1] - to[1], o[2] - to[2]), bone = far > 0.56 ? Math.min(0.39, far * 0.511) : 0.39; return [o, ...bend(o, to, bone, bone, p.knee?.[k] ?? [0, 0.1, 1])]; };
  const [ol, kl, al] = leg('l'), [or, kr, ar] = leg('r');

  // Clothes on the upper body. Cloth gathers slightly at the waist and elbows.
  const cloth = mat(w.topColor, 'cloth'), folds = (x, y) => 0.0028 * Math.sin(y * 62 + Math.sin(x * 16) * 1.6) * Math.max(0, 1 - Math.abs(y - hip[1] - 0.06) * 11) * Math.max(0, 1 - Math.abs(x - hip[0]) * 5);
  const sl = w.sleeve === 'short' ? 0.55 : 1, cuff = 0.044;
  const sleeve = (a, e, h) => (sl === 1 ? [limb(a, e, 0.056 * B, 0.05), limb(e, mix(e, h, 0.86), 0.05, cuff)] : [limb(a, mix(a, e, 0.75), 0.06 * B, 0.062)]);
  const long = w.top === 'coat' ? 0.3 : w.top === 'kurta' ? 0.26 : 0.05, robe = w.bottom === 'galabeya', hemY = robe ? 0.09 : hip[1] - long;
  const trunk = cut(0.014, bump(blend(0.07, limb(chest, [hip[0], hip[1] + 0.1, hip[2]], 0.136 * B, 0.136 * B), limb(sh.l, sh.r, 0.062 * B), limb([hip[0], hip[1] + 0.1, hip[2]], [robe ? (feet.l[0] + feet.r[0]) / 2 : hip[0], hemY - 0.1, robe ? (feet.l[2] + feet.r[2]) / 2 : hip[2]], 0.138 * B, (robe ? 0.225 : 0.158 + long * 0.14) * B), limb(chest, neck, 0.085, 0.058), ...(long > 0.2 && !robe && p.hip > 0.6 ? [limb(ol, kl, 0.1 * B, 0.088), limb(or, kr, 0.1 * B, 0.088)] : [])), folds), half('y', hemY, 1));
  put(blend(0.035, trunk, ...sleeve(sh.l, el, hl), ...sleeve(sh.r, er, hr)), cloth);
  if (w.stripe) put(keep(0.004, { ...trunk, d: (x, y, z) => trunk.d(x, y, z) - 0.004 }, block([chest[0], hip[1] + 0.21, chest[2]], [0.42, 0.075, 0.6], 0.004)), mat(w.stripe, 'cloth'));
  if (w.vest) put(cut(0.01, blend(0.05, limb(chest, [hip[0], hip[1] + 0.06, hip[2]], 0.155 * B, 0.146 * B), limb([chest[0] + 0.1, chest[1] + 0.07, chest[2]], [chest[0] - 0.1, chest[1] + 0.07, chest[2]], 0.085)), block([chest[0], chest[1] + 0.06, chest[2] + 0.16], [0.09, 0.5, 0.2], 0.02)), mat(w.vest, 'cloth'));
  if (w.apron) put(keep(0.01, blend(0.05, limb([chest[0], chest[1] - 0.05, chest[2]], [hip[0], hip[1] - 0.2, hip[2]], 0.155 * B, 0.18 * B)), block([hip[0], hip[1] + 0.05, hip[2] + 0.17], [0.3, 0.62, 0.26], 0.03)), mat(w.apron, 'cloth'));
  if (w.collar) put(ring([neck[0], neck[1] - 0.045, neck[2] - 0.004], 0.075, 0.02, 'y'), mat(w.collar, 'cloth'));

  // Lower body.
  const low = mat(w.bottomColor, 'cloth');
  if (robe) put(blend(0.02, limb(mix(kl, al, 0.6), al, 0.04, 0.036), limb(mix(kr, ar, 0.6), ar, 0.04, 0.036)), s);
  else if (w.bottom === 'skirt' || w.bottom === 'dress') {
    const hem = w.bottom === 'galabeya' ? 0.06 : (w.hem ?? 0.14), cx = (feet.l[0] + feet.r[0]) / 2, cz = (feet.l[2] + feet.r[2]) / 2, wide = w.bottom === 'galabeya' ? 0.17 : 0.215;
    const pl = (x, y, z) => 0.012 * Math.max(0, (hip[1] - y) / hip[1]) * Math.sin(Math.atan2(z - cz, x - cx) * 9);
    put(cut(0.012, bump(blend(0.13, limb([hip[0], hip[1] + 0.02, hip[2]], [cx, hem + 0.05, cz], 0.135 * B, wide * B), limb(kl, [kl[0] * 0.7, hem + 0.1, kl[2] * 0.8], 0.07, 0.1), limb(kr, [kr[0] * 0.7, hem + 0.1, kr[2] * 0.8], 0.07, 0.1)), pl), half('y', hem, 1)), w.bottom === 'galabeya' ? cloth : low);
    put(blend(0.02, limb(kl, al, 0.05, 0.04), limb(kr, ar, 0.05, 0.04)), w.bottom === 'galabeya' ? s : mat(w.legs ?? C.charcoal, 'cloth'));
  } else {
    const end = w.bottom === 'shorts' ? 0.3 : 0.92;
    put(blend(0.045, egg([hip[0], hip[1] - 0.005, hip[2]], [0.14 * B, 0.1, 0.12 * B]), limb(ol, kl, 0.083 * B, 0.069), limb(or, kr, 0.083 * B, 0.069), limb(kl, mix(kl, al, end), 0.069, 0.058), limb(kr, mix(kr, ar, end), 0.069, 0.058)), low);
    put(blend(0.01, limb(mix(kl, al, 0.8), al, 0.036), limb(mix(kr, ar, 0.8), ar, 0.036)), w.bottom === 'shorts' ? s : mat('#f0ebe2', 'cloth'));
  }
  const shoe = (f, k) => { const a = p.footTurn?.[k] ?? (k === 'l' ? 0.12 : -0.12), q = (x, y, z) => rotY([f[0] + x, y + f[1] - 0.05, f[2] + z], a, [f[0], f[2]]); return cut(0.006, blend(0.05, limb(q(0, 0.055, -0.045), q(0, 0.047, 0.085), 0.05, 0.046), limb(q(0, 0.09, -0.04), q(0, 0.07, 0.02), 0.044, 0.04)), half('y', f[1] - 0.048, 1)); };
  put(blend(0, shoe(feet.l, 'l'), shoe(feet.r, 'r')), mat(w.shoes, 'rubber'));
  put(blend(0, ...['l', 'r'].map((k) => keep(0.004, shoe(feet[k], k), block([feet[k][0], feet[k][1] - 0.035, feet[k][2]], [0.5, 0.032, 0.5], 0.004)))), mat(w.sole ?? '#efe9df', 'rubber'));

  // Hands: mittens with a thumb, or a closed grip.
  const hand = (h, e, k) => { const d = V(h).sub(V(e)).normalize(), side = k === 'l' ? 1 : -1, tip = V(h).addScaledVector(d, p.grip?.[k] ? 0.022 : 0.05), across = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 0, 1)).normalize().multiplyScalar(-side), th = V(h).addScaledVector(d, 0.03).addScaledVector(across, 0.036).add(new THREE.Vector3(0, 0, 0.02));
    return blend(0.022, limb(mix(e, h, sl === 1 ? 0.8 : 0), h, sl === 1 ? 0.034 : 0.05, 0.036), limb(h, arr(tip), 0.042, p.grip?.[k] ? 0.044 : 0.032), limb(h, arr(th), 0.018, 0.0155)); };
  put(blend(0, hand(hl, el, 'l'), hand(hr, er, 'r')), s, cell * 0.8);

  // Head, built facing forward and then turned on the neck.
  const H = new THREE.Group(); H.position.set(...head); H.rotation.set(p.nod, p.turn, p.tilt, 'YXZ'); H.scale.setScalar(p.headScale ?? 1.13); g.add(H);
  const on = (shape, material, c = cell * 0.75) => { const m = new THREE.Mesh(sculpt(shape, c), material); m.castShadow = m.receiveShadow = true; H.add(m); return m; };
  const hc = hairs[w.hairColor] ?? w.hairColor, hm = mat(hc, 'clay', { roughness: 0.7 });
  const skull = (blend(0.03, egg([0, 0.015, 0], [0.148, 0.168, 0.152]), egg([0, -0.075, 0.022], [0.108, 0.088, 0.112]), limb([0, 0, 0.145], [0, -0.026, 0.163], 0.014, 0.021), ...(w.scarf ? [] : [egg([0.147, -0.004, 0], [0.018, 0.036, 0.027]), egg([-0.147, -0.004, 0], [0.018, 0.036, 0.027])]), limb([0, -0.1, -0.01], [0, -0.24, -0.02], 0.056, 0.058))); on(skull, s); const fz = (x, y) => front(skull, x, y);
  if (face) {
    const dark = mat('#231a1e', 'enamel'), squint = p.smile ? 0.7 : 1;
    on(blend(0, ...[1, -1].map((x) => egg([x * 0.054, 0.018, fz(x * 0.054, 0.018) - 0.004], [0.0152, 0.0205 * squint, 0.011]))), dark, 0.0035);
    on(blend(0, ...[1, -1].map((x) => ball([x * 0.054 + 0.0045, 0.0262, fz(x * 0.054, 0.018) + 0.0058], 0.0037))), mat('#fff', 'plain', { emissive: '#fff', emissiveIntensity: 0.25 }), 0.0018);
    on(blend(0, ...[1, -1].map((x) => limb([x * 0.036, 0.061 + (p.brow ?? 0), fz(x * 0.036, 0.061)], [x * 0.076, 0.059 - (p.brow ?? 0) * 0.5, fz(x * 0.076, 0.059)], 0.0066, 0.0046))), mat(w.scarf || w.hair === 'bald' ? '#3b2a26' : hc, 'clay'), 0.0035);
    const sm = p.smile ?? 0.4, mouth = []; for (let i = -3; i < 3; i++) { const f = (t) => { const x = t * 0.0115, y = -0.078 + sm * 0.0021 * t * t; return [x, y, fz(x, y) + 0.0005]; }; mouth.push(limb(f(i), f(i + 1), 0.0046)); }
    on(blend(0.002, ...mouth), mat('#8c4038', 'clay'), 0.003);
    const blush = mat(new THREE.Color(skin[tone] ?? tone).lerp(new THREE.Color('#d9584f'), 0.22), 'clay'); on(blend(0, ...[1, -1].map((x) => egg([x * 0.086, -0.031, fz(x * 0.086, -0.031) - 0.0098], [0.024, 0.017, 0.0105]))), blush, 0.004);
    if (w.glasses) on(blend(0.002, ...[1, -1].map((x) => ring([x * 0.054, 0.018, 0.162], 0.034, 0.0048)), limb([0.02, 0.02, 0.163], [-0.02, 0.02, 0.163], 0.004), ...[1, -1].map((x) => limb([x * 0.088, 0.022, 0.158], [x * 0.146, 0.018, 0.02], 0.0042))), mat(w.glasses, 'enamel'), 0.0035);
    if (w.beard) on(keep(0.012, bump(blend(0.03, egg([0, -0.078, 0.022], [0.117, 0.096, 0.121]), egg([0, 0.0, -0.01], [0.153, 0.1, 0.13])), (x, y, z) => 0.0022 * Math.sin(x * 150) * Math.sin(y * 150 + z * 90)), cut(0.012, block([0, -0.11, 0.05], [0.4, 0.155, 0.24], 0.02), egg([0, -0.07, 0.15], [0.036, 0.018, 0.05]))), hm);
    if (w.moustache) on(blend(0.008, ...[1, -1].map((x) => limb([x * 0.006, -0.05, 0.146], [x * 0.044, -0.062, 0.13], 0.012, 0.006))), hm, 0.004);
  }
  const strand = (x, y, z) => 0.003 * Math.sin(Math.atan2(x, z) * 34 + y * 24);
  const cutFace = (y, d = 0.03) => block([0, y - 0.2, 0.14 + d], [0.265, 0.4, 0.17], 0.07);
  if (w.scarf) {
    const sc = mat(w.scarf, 'cloth');
    on(cut(0.012, bump(blend(0.05, egg([0, 0.026, -0.012], [0.17, 0.183, 0.172]), egg([0, -0.1, 0.0], [0.135, 0.11, 0.13]), limb([0, -0.15, 0], [0, -0.24, -0.01], 0.125, 0.15), limb([0.02, -0.19, 0.08], [-0.09, -0.32, 0.1], 0.06, 0.05)), (x, y, z) => 0.0045 * Math.sin(y * 58 + x * 26 + z * 10) * (y < 0.02 ? 1 : 0.35)), egg([0, -0.012, 0.15], [0.104, 0.122, 0.13])), sc);
  } else if (w.cap) {
    on(cut(0.01, bump(egg([0, 0.02, -0.008], [0.16, 0.18, 0.166]), strand), cutFace(0.06, 0), half('y', -0.05, 1)), hm);
    on(blend(0.02, cut(0.008, egg([0, 0.05, -0.004], [0.172, 0.166, 0.178]), half('y', 0.068, 1)), keep(0.01, egg([0, 0.074, 0.15], [0.128, 0.018, 0.13]), half('z', 0.09, -1))), mat(w.cap, 'cloth'));
  } else if (w.hair !== 'bald') {
    const shape = {
      short: () => cut(0.014, bump(blend(0.03, egg([0, 0.034, -0.012], [0.163, 0.172, 0.168]), egg([0.045, 0.15, 0.055], [0.1, 0.055, 0.085])), strand), cutFace(0.085), half('y', -0.055, 1)),
      curly: () => cut(0.012, bump(egg([0, 0.05, -0.014], [0.182, 0.182, 0.18]), (x, y, z) => 0.015 * Math.sin(x * 62) * Math.sin(y * 62) * Math.sin(z * 62 + 1)), cutFace(0.09), half('y', -0.06, 1)),
      long: () => cut(0.014, bump(blend(0.05, egg([0, 0.03, -0.014], [0.17, 0.176, 0.172]), limb([0.1, -0.05, -0.06], [0.115, -0.25, -0.055], 0.075, 0.05), limb([-0.1, -0.05, -0.06], [-0.115, -0.25, -0.055], 0.075, 0.05), limb([0, -0.05, -0.11], [0, -0.27, -0.1], 0.08, 0.06)), strand), block([0, -0.12, 0.13], [0.232, 0.42, 0.2], 0.08)),
      bun: () => blend(0.02, cut(0.014, bump(egg([0, 0.03, -0.012], [0.164, 0.172, 0.168]), strand), cutFace(0.085), half('y', -0.06, 1)), bump(ball([0, 0.15, -0.13], 0.075), strand)),
      side: () => cut(0.014, bump(blend(0.05, egg([0, 0.036, -0.012], [0.166, 0.175, 0.17]), limb([-0.1, 0.13, 0.09], [0.12, 0.1, 0.1], 0.06, 0.035)), strand), cutFace(0.075), half('y', -0.05, 1)),
      receding: () => cut(0.02, bump(egg([0, 0.02, -0.02], [0.16, 0.15, 0.158]), strand), egg([0, 0.13, 0.05], [0.13, 0.12, 0.17]), cutFace(0.1), half('y', -0.06, 1)),
    }[w.hair] ?? null;
    if (shape) on(shape(), hm);
  }

  // Bags hang from the body.
  if (w.bag?.kind === 'backpack') backpack(put, w.bag.color, chest, hip, B, w.bag.accent, trunk);
  if (w.bag?.kind === 'tote') { const k = w.bag.side ?? 'l', x = k === 'l' ? 1 : -1, bx = sh[k][0] + x * 0.1, by = hip[1] - 0.04, bz = 0.02; put(bump(block([bx, by, bz], [0.1, 0.3, 0.28], 0.045), (a, b, c) => 0.006 * Math.sin(b * 26 + c * 12)), mat(w.bag.color, 'cloth')); put(blend(0.004, limb([bx, by + 0.14, bz - 0.08], [sh[k][0] + x * 0.02, sh[k][1] + 0.075, 0], 0.011), limb([bx, by + 0.14, bz + 0.08], [sh[k][0] + x * 0.02, sh[k][1] + 0.075, 0], 0.011)), mat(w.bag.strap ?? w.bag.color, 'cloth'), 0.006); }
  if (w.bag?.kind === 'cross') { const by = hip[1] + 0.02; put(blend(0.01, block([hip[0] - 0.19 * B, by, 0.03], [0.09, 0.17, 0.22], 0.03)), mat(w.bag.color, 'clay')); const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14, x = hip[0] - 0.14 * B + t * 0.25 * B, y = by + 0.06 + t * (sh.l[1] + 0.045 - by - 0.06); pts.push([x, y, Math.max(chest[2], front(trunk, x, y, 0.6)) + 0.004]); } put(blend(0.004, ...pts.slice(1).map((q, i) => limb(pts[i], q, 0.0125))), mat(w.bag.strap ?? w.bag.color, 'cloth'), 0.007); }
  g.userData = { head, hands: { l: hl, r: hr }, chest, hip };
  return g;
}
function backpack(put, color, chest, hip, B, accent = C.mango, trunk) {
  const z = chest[2] - 0.235, y = chest[1] - 0.1, c = mat(color, 'cloth');
  put(bump(blend(0.03, block([chest[0], y, z], [0.31, 0.43, 0.17], 0.075), block([chest[0], y - 0.08, z - 0.09], [0.24, 0.19, 0.08], 0.035)), (a, b) => 0.003 * Math.sin(b * 40)), c);
  put(blend(0.004, limb([chest[0] - 0.1, y - 0.005, z - 0.132], [chest[0] + 0.1, y - 0.005, z - 0.132], 0.006), limb([chest[0] - 0.12, y + 0.15, z - 0.078], [chest[0] + 0.12, y + 0.15, z - 0.078], 0.006)), mat(accent, 'cloth'), 0.005);
  put(blend(0.006, ...[1, -1].flatMap((x) => { const X = chest[0] + x * 0.095 * B, on = (dx, yy) => [X + x * dx, yy, front(trunk, X + x * dx, yy, 0.6) + 0.003], q = [[X, y + 0.18, z + 0.07], [X, chest[1] + 0.142, chest[2] - 0.03], [X, chest[1] + 0.128, chest[2] + 0.03], ...[0.1, 0.06, 0.02, -0.03, -0.08, -0.13].map((e) => on(0, chest[1] + e)), on(0.015, chest[1] - 0.18), [X + x * 0.06, chest[1] - 0.22, chest[2] + 0.03], [X + x * 0.02, y - 0.15, z + 0.07]]; return q.slice(1).map((e, i) => limb(q[i], e, 0.0165)); })), c, 0.008);
}
/** A mixed crowd that looks like a Cairo morning. */
export const cast = [
  { tone: 'wheat', wear: { scarf: C.rose, topColor: '#f1e6d6', top: 'coat', bottom: 'trousers', bottomColor: '#5a6c8a', shoes: '#f1ece4', bag: { kind: 'tote', color: C.aubergine } } },
  { tone: 'tan', wear: { hair: 'curly', topColor: C.pistachio, bottomColor: '#3e5173', shoes: '#f4f0e8', bag: { kind: 'backpack', color: C.navy } } },
  { tone: 'light', wear: { hair: 'long', hairColor: 'brown', topColor: C.mango, bottom: 'skirt', bottomColor: '#4b3a63', shoes: C.brick, bag: { kind: 'cross', color: '#7b3a22' } } },
  { tone: 'brown', wear: { hair: 'short', beard: true, topColor: '#eef0ee', bottomColor: '#4b4a55', collar: '#eef0ee', shoes: '#3a2a26', bag: { kind: 'cross', color: '#4a2f25' } } },
  { tone: 'deep', wear: { hair: 'bun', topColor: C.teal, bottom: 'dress', bottomColor: C.teal, shoes: '#e9d3b2', bag: { kind: 'tote', color: C.mango } } },
  { tone: 'tan', wear: { hair: 'receding', hairColor: 'grey', moustache: true, topColor: '#8fa3b8', bottomColor: '#6b5a4a', shoes: '#3a2a26' }, build: 1.14 },
  { tone: 'wheat', wear: { scarf: C.teal, topColor: C.plum, bottom: 'skirt', bottomColor: '#3a3440', shoes: '#2b2430', bag: { kind: 'backpack', color: '#d98a8f' }, glasses: '#2b2430' } },
  { tone: 'light', wear: { hair: 'side', topColor: C.brick, bottomColor: '#dcc39a', shoes: '#f4f0e8', glasses: '#4a2f25', bag: { kind: 'backpack', color: C.olive } } },
  { tone: 'brown', wear: { cap: C.sky, topColor: '#f3efe6', stripe: C.sky, bottomColor: '#3a3440', shoes: C.mango, bag: { kind: 'backpack', color: C.charcoal } } },
  { tone: 'tan', wear: { hair: 'short', hairColor: 'white', beard: true, topColor: '#d8dfe0', top: 'kurta', bottom: 'galabeya', bottomColor: '#d8dfe0', shoes: '#6b4630' }, build: 1.08 },
  { tone: 'wheat', wear: { scarf: C.mango, topColor: C.sky, bottom: 'trousers', bottomColor: '#f0e8da', shoes: '#d98a8f', bag: { kind: 'cross', color: C.ink } } },
  { tone: 'deep', wear: { hair: 'short', topColor: C.aubergine, bottomColor: '#6f7a45', shoes: '#f4f0e8', bag: { kind: 'tote', color: '#efe2c8', side: 'r' } } },
];
export const walk = (t = 0, back = 1) => { const a = Math.sin(t), b = Math.cos(t); return { hip: 0.775 + 0.012 * Math.abs(b), feet: { l: [0.085, 0.05 + Math.max(0, -b) * 0.07, a * 0.2], r: [-0.085, 0.05 + Math.max(0, b) * 0.07, -a * 0.2] }, hands: { l: [0.23, 0.74 + Math.abs(a) * 0.03, -a * 0.17 * back + 0.05], r: [-0.23, 0.74 + Math.abs(a) * 0.03, a * 0.17 * back + 0.05] }, lean: [0, 0.03] }; };
