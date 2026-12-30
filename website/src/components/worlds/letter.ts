import * as THREE from 'three';
import { ease, mix, people, scatter, span, type Build } from './kit';

/** Where to stand so that, from above, a crowd spells the letter ب: a bowl of rows, and a dot under it. */
function places(rows: number): { x: number; z: number; dot: boolean; along: number }[] {
  const out: { x: number; z: number; dot: boolean; along: number }[] = [], R = 2.6, side = 4.6, flat = 5.4, arc = (Math.PI / 2) * R, len = side * 2 + arc * 2 + flat, n = 29;
  for (let i = 0; i < n; i++) for (let r = 0; r < rows; r++) {
    const s = (i / (n - 1)) * len, o = (r - (rows - 1) / 2) * 0.82; let x: number, z: number;
    if (s < side) { x = -flat / 2 - R + o; z = -side + s; } else if (s < side + arc) { const a = (s - side) / R; x = -flat / 2 - Math.cos(a) * (R - o); z = Math.sin(a) * (R - o); } else if (s < side + arc + flat) { x = -flat / 2 + s - side - arc; z = R - o; } else if (s < side + arc * 2 + flat) { const a = (s - side - arc - flat) / R; x = flat / 2 + Math.sin(a) * (R - o); z = Math.cos(a) * (R - o); } else { x = flat / 2 + R - o; z = -(s - side - arc * 2 - flat); }
    out.push({ x, z, dot: false, along: s / len });
  }
  for (const [ring, count] of [[0, 1], [0.84, 6], [1.66, 12]] as const) for (let i = 0; i < count; i++) { const a = (i / count) * Math.PI * 2; out.push({ x: Math.cos(a) * ring, z: 6.9 + Math.sin(a) * ring, dot: true, along: 0.5 }); }
  return out;
}
const build: Build = async (k) => {
  const spots = places(k.small ? 3 : 4), extra = k.small ? 24 : 70, crowd = await people(k.scene, spots.length + extra), rnd = scatter(11), W = 17;
  // Whoever is already nearest across the square takes the place, so nobody runs through everyone else.
  const order = spots.slice().sort((a, b) => a.x - b.x), folk = Array.from({ length: crowd.count }, (_, i) => { const s = order[i], x = s ? mix(-W, W, (i + rnd()) / order.length) : (rnd() - 0.5) * W * 2; return { s, x, z: s ? -7 + rnd() * 15 : rnd() < 0.5 ? -11 + rnd() * 3 : 11 + rnd() * 3.5, way: rnd() < 0.4 ? -1 : 1, v: 0.8 + rnd() * 0.5, turn: 0, phase: rnd() * 6, late: rnd(), up: 0, size: 0.96 + rnd() * 0.12, moves: 1 }; });
  const cards = new THREE.InstancedMesh(new THREE.BoxGeometry(0.84, 0.84, 0.05), new THREE.MeshBasicMaterial(), spots.length); cards.frustumCulled = false; k.scene.add(cards);
  const line = new THREE.Color(), dot = new THREE.Color('#ffa91f'), edge = new THREE.Color('#ffffff'), c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), tilt = new THREE.Euler(), at = new THREE.Vector3(), size = new THREE.Vector3(), ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hand = new THREE.Vector3(0, 0, 99), v = new THREE.Vector2();
  let wide = 1;
  return {
    shape: (a) => { wide = Math.max(1, 1.18 / a); },
    theme: (dark) => { crowd.theme(dark); line.set('#6a1b52'); },
    frame: (dt, time, p) => {
      if (k.pointer.on) { ray.setFromCamera(v.set(k.pointer.x, k.pointer.y), k.camera); ray.ray.intersectPlane(ground, hand); } else hand.set(0, 0, 99);
      folk.forEach((f, i) => {
        const called = f.s && p > 0.12 + f.late * 0.26; let vx = f.way * f.v, vz = 0, far = 0;
        if (called) { const dx = f.s!.x - f.x, dz = f.s!.z - f.z; far = Math.hypot(dx, dz); const pace = Math.min(5.5, far * 2.4); vx = far > 0.02 ? (dx / far) * pace : 0; vz = far > 0.02 ? (dz / far) * pace : 0; }
        f.x += vx * dt; f.z += vz * dt; if (!called) { if (f.x > W) f.x = -W; if (f.x < -W) f.x = W; }
        const speed = Math.hypot(vx, vz), goal = speed > 0.15 ? Math.atan2(vx, vz) : 0; f.turn += Math.atan2(Math.sin(goal - f.turn), Math.cos(goal - f.turn)) * Math.min(1, dt * 7); f.phase += speed * dt * 6.6; f.moves += (Math.min(1, speed) - f.moves) * Math.min(1, dt * 6);
        crowd.set(i, f.x, f.z, f.turn, f.phase, f.moves, f.size);
        if (!f.s) return;
        const ready = called && far < 0.5 && p > 0.42 + f.s.along * 0.16; f.up += ((ready ? 1 : 0) - f.up) * Math.min(1, dt * 7);
        const near = Math.max(0, 1 - Math.hypot(f.x - hand.x, f.z - hand.z) / 2.1), wave = p > 0.72 ? Math.max(0, Math.sin(time * 2.6 - f.s.along * 9)) ** 6 : 0, up = f.up;
        q.setFromEuler(tilt.set(-0.95 + near * 0.5 + wave * 0.35, 0, 0)); m.compose(at.set(f.x, mix(1.15, 2.02, ease(up)) + near * 0.7 + wave * 0.45, f.z + 0.18), q, size.setScalar(Math.max(0.0001, up * (1 + wave * 0.12)))); cards.setMatrixAt(i, m); cards.setColorAt(i, c.copy(f.s.dot ? dot : line).lerp(edge, wave * 0.35 + near * 0.3));
      });
      crowd.done(); cards.instanceMatrix.needsUpdate = true; if (cards.instanceColor) cards.instanceColor.needsUpdate = true;
      const rise = ease(span(p, 0.1, 0.62)); k.camera.position.set(mix(-3.4, 0, rise) + k.pointer.x * 0.5, mix(2.5, 24 * wide, rise), mix(12.5, 3 + 13.6 * wide, rise)); k.camera.lookAt(0, mix(1.5, 0, rise), mix(0, 2.9, rise));
    },
  };
};
export default build;
