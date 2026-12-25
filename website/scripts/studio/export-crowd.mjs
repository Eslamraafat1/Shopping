// Turns the sculpted people into small meshes for the live crowd: public/models/crowd.bin
// node scripts/studio/export-crowd.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { openStudio } from './render.mjs';

const studio = await openStudio();
const r = await studio.page(async () => {
  const THREE = await import('three'), { cast, person } = await import('./people.js'), { SimplifyModifier } = await import('three/addons/modifiers/SimplifyModifier.js');
  // Joins vertices that share a place (and a colour, when there is one).
  const weld = (g) => { const p = g.attributes.position, c = g.attributes.color, ix = g.index, seen = new Map(), pos = [], col = [], idx = []; const n = ix ? ix.count : p.count; for (let i = 0; i < n; i++) { const k = ix ? ix.getX(i) : i, key = [p.getX(k), p.getY(k), p.getZ(k)].map((x) => Math.round(x * 2000)).join() + (c ? [c.getX(k), c.getY(k), c.getZ(k)].map((x) => Math.round(x * 200)).join() : ''); let v = seen.get(key); if (v === undefined) { v = pos.length / 3; seen.set(key, v); pos.push(p.getX(k), p.getY(k), p.getZ(k)); if (c) col.push(c.getX(k), c.getY(k), c.getZ(k)); } idx.push(v); } const tri = []; for (let i = 0; i < idx.length; i += 3) if (idx[i] !== idx[i + 1] && idx[i + 1] !== idx[i + 2] && idx[i] !== idx[i + 2]) tri.push(idx[i], idx[i + 1], idx[i + 2]); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (c) o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o.setIndex(tri); return o; };
  const pick = [0, 1, 2, 3, 6, 7, 8, 10], out = [];
  for (const i of pick) {
    const hold = i === 0 || i === 3 || i === 7, c = cast[i], g = person({ ...c, wear: hold ? { ...c.wear, bag: undefined } : c.wear, face: false, cell: 0.026, pose: hold ? { hands: { l: [0.12, 0.96, 0.25], r: [-0.12, 0.96, 0.25] }, elbow: { l: [0.8, -0.7, 0], r: [-0.8, -0.7, 0] } } : {} });
    g.updateMatrixWorld(true); const P = [], C = []; const v = new THREE.Vector3();
    const all = []; g.traverse((o) => { if (o.isMesh) all.push(o); });
    for (const o of all) {
      let geo = o.geometry.clone().applyMatrix4(o.matrixWorld); for (const k of Object.keys(geo.attributes)) if (k !== 'position') geo.deleteAttribute(k);
      geo = weld(geo); const n = geo.attributes.position.count, keep = Math.max(40, Math.round(n * 0.12)); if (n > 120) geo = await new SimplifyModifier().modify(geo, n - keep);
      const flat = geo.index ? geo.toNonIndexed() : geo, p = flat.attributes.position, col = (o.material.color ?? new THREE.Color('#888')).clone();
      for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k); P.push(v.x, v.y, v.z); C.push(col.r, col.g, col.b); }
    }
    let geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo = weld(geo); geo.computeVertexNormals();
    const p = geo.attributes.position, n = geo.attributes.normal, q = geo.attributes.color, s = (x) => Math.round(Math.sqrt(Math.min(1, x)) * 255);
    out.push({ hold, skirt: ['skirt', 'dress', 'galabeya'].includes(c.wear.bottom), pos: Array.from(p.array, (x) => Math.round(x * 16000)), nor: Array.from(n.array, (x) => Math.round(x * 127)), col: Array.from(q.array, s), idx: Array.from(geo.index.array) });
  }
  return out;
});
await studio.close();
const parts = [], head = []; let at = 0; const push = (a) => { const b = Buffer.from(a.buffer), pad = (4 - (b.length % 4)) % 4; parts.push(b, Buffer.alloc(pad)); const o = at; at += b.length + pad; return o; };
for (const f of r) head.push({ hold: f.hold, skirt: f.skirt, v: f.pos.length / 3, i: f.idx.length, pos: push(new Int16Array(f.pos)), nor: push(new Int8Array(f.nor)), col: push(new Uint8Array(f.col)), idx: push(new Uint16Array(f.idx)) });
let h = Buffer.from(JSON.stringify(head)); h = Buffer.concat([h, Buffer.alloc((4 - (h.length % 4)) % 4, 32)]); const n = Buffer.alloc(4); n.writeUInt32LE(h.length);
const all = Buffer.concat([n, h, ...parts]); mkdirSync('public/models', { recursive: true }); writeFileSync('public/models/crowd.bin', all);
console.log(head.map((x) => `${x.v}v/${x.i / 3}t`).join(' '), `${(all.length / 1024).toFixed(0)} KB, ${(gzipSync(all).length / 1024).toFixed(0)} KB gzipped`);
