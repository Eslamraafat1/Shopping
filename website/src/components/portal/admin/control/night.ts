import * as THREE from 'three';
import { clamp, scatter, type Build } from '@/components/worlds/kit';
import type { CityArea, CityFlow } from '../city';

/** What React hands the scene. It is read on every frame, so live numbers move the city without building it again. */
export interface Night { areas: CityArea[]; flows: CityFlow[]; labels: Map<string, HTMLElement>; picked: string | null }
const MAX = 12, TRAINS = 90;
/** Like any line map: the crowded centre is opened up and the far ends are pulled in. */
const spread = (all: number[], v: number): number => { const s = [...all].sort((a, b) => a - b), rank = s.indexOf(v) / Math.max(1, s.length - 1), real = (v - s[0]!) / (s.at(-1)! - s[0]! || 1); return rank * 0.74 + real * 0.26; };

/** The network at night: a station for each area, a tower of parcels waiting or moving there, and a train for the trips of the next day. */
export const nightBuild = (live: { current: Night }): Build => ({ scene, camera, small, pointer, host }) => {
  // A phone gets a tall city, set low enough to leave the words above it free.
  const tall = host.clientWidth < host.clientHeight * 0.8, W = tall ? 8 : 17, D = tall ? 13 : 10, low = tall ? -2.6 : 0;
  scene.fog = new THREE.Fog('#1c0a18', tall ? 30 : 22, tall ? 56 : 44);
  scene.add(new THREE.HemisphereLight('#dcc4ff', '#4a1b4a', 1.7)); const sun = new THREE.DirectionalLight('#ffd9b8', 1.7); sun.position.set(-6, 12, 7); scene.add(sun);
  const { areas } = live.current, xs = areas.map((a) => a.lng), ys = areas.map((a) => a.lat);
  const at = new Map(areas.map((a) => [a.id, new THREE.Vector3((spread(xs, a.lng) - 0.5) * W, 0, (0.5 - spread(ys, a.lat)) * D)]));
  // Tracks, one for each pair of places, bent like a line map.
  const tracks = live.current.flows.flatMap((f) => { const a = at.get(f.from), b = at.get(f.to); if (!a || !b || a === b) return []; const mid = a.clone().add(b).multiplyScalar(0.5), side = new THREE.Vector3(b.z - a.z, 0, a.x - b.x).normalize().multiplyScalar(a.distanceTo(b) * 0.1); mid.add(side).setY(0.1 + a.distanceTo(b) * 0.05); const c = new THREE.QuadraticBezierCurve3(a.clone().setY(0.08), mid, b.clone().setY(0.08)); return [{ key: `${f.from}>${f.to}`, curve: c, length: c.getLength() }]; });
  // The city around the lines: low dark blocks, a few with a light on.
  const rnd = scatter(11), blocks = small ? 160 : 340, city = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }), blocks), m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), ink = new THREE.Color();
  // Nothing is built on a track or against a station, so every train stays in sight.
  const near = [...[...at.values()].map((v) => [v.x, v.z, 1.25] as const), ...tracks.flatMap((t) => t.curve.getPoints(14).map((v) => [v.x, v.z, 0.75] as const))], lamps: number[] = [];
  for (let i = 0; i < blocks; i++) { let x = 0, z = 0, tries = 0; do { x = (rnd() - 0.5) * 34; z = (rnd() - 0.5) * 22; } while (near.some((n) => Math.hypot(n[0] - x, n[1] - z) < n[2]) && ++tries < 14); if (tries >= 14) { x = (rnd() < 0.5 ? -1 : 1) * (10 + rnd() * 8); z = -7 - rnd() * 6; } const h = 0.15 + rnd() ** 3 * 1.5; if (rnd() > 0.45) lamps.push(x + (rnd() - 0.5) * 0.3, h + 0.05, z + (rnd() - 0.5) * 0.3); m.compose(p.set(x, h / 2 - 0.02, z), q, s.set(0.35 + rnd() * 0.6, h, 0.35 + rnd() * 0.6)); city.setMatrixAt(i, m); city.setColorAt(i, ink.set(rnd() > 0.93 ? '#8a4f86' : rnd() > 0.5 ? '#4b2450' : '#3d1c43')); }
  scene.add(city);
  const glow = new THREE.BufferGeometry(); glow.setAttribute('position', new THREE.Float32BufferAttribute(lamps, 3)); const lamp = new THREE.PointsMaterial({ color: '#ffcf7a', size: 0.09 }); const lights = new THREE.Points(glow, lamp); scene.add(lights);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 60).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#241021' })); ground.position.y = -0.03; scene.add(ground);
  const rail = new THREE.MeshBasicMaterial({ color: '#c77fae' }); // The city is drawn first and then forgotten, so no block ever stands in front of a line, a train or a station.
  const over = <T extends THREE.Object3D>(o: T, order = 2): T => { o.renderOrder = order; return o; }, veil = over(new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), new THREE.MeshBasicMaterial({ colorWrite: false })), 1); veil.frustumCulled = false; veil.onBeforeRender = (r) => r.clearDepth(); scene.add(veil);
  for (const t of tracks) scene.add(over(new THREE.Mesh(new THREE.TubeGeometry(t.curve, 28, 0.05, 6), rail)));
  const trains = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.2, 0.62), new THREE.MeshBasicMaterial({ color: '#ffffff' }), TRAINS); trains.frustumCulled = false; scene.add(over(trains));
  // Stations: a lit ring, and a tower of parcels.
  const rings = new Map(areas.map((a) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.09, 10, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fbf1f7' })), dot = new THREE.Mesh(new THREE.CircleGeometry(0.44, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2b0f25' })); const o = at.get(a.id)!; r.position.copy(o).setY(0.06); dot.position.copy(o).setY(0.05); scene.add(over(r), over(dot)); return [a.id, r] as const; }));
  const tower = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.26, 0.42), new THREE.MeshLambertMaterial({ color: '#ffffff' }), areas.length * MAX); tower.frustumCulled = false; scene.add(over(tower));
  const height = new Map(areas.map((a) => [a.id, 0])), look = new THREE.Vector3(0, 0, low + 0.4), aim = new THREE.Vector3(), v = new THREE.Vector3(), gone = new THREE.Matrix4().makeScale(0, 0, 0), up = new THREE.Vector3(0, 1, 0), tangent = new THREE.Vector3();
  let far = 17, turn = 0, tilt = 0;
  return {
    shape: (aspect) => { far = aspect < 0.8 ? 29 : aspect < 1.4 ? 22 : 16.5; },
    frame: (dt, time) => {
      const now = live.current, pick = now.picked ? at.get(now.picked) : undefined, top = Math.max(1, ...now.flows.map((f) => f.n));
      turn += ((pointer.on ? pointer.x * 0.22 : 0) - turn) * Math.min(1, dt * 2.5); tilt += ((pointer.on ? pointer.y * 1.4 : 0) - tilt) * Math.min(1, dt * 2.5);
      const a = Math.sin(time * 0.11) * 0.16 + turn, d = pick ? far * 0.62 : far; aim.set(pick?.x ?? 0, 0, (pick?.z ?? low) + 0.4); look.lerp(aim, Math.min(1, dt * 2.2));
      p.set(look.x + Math.sin(a) * d * 0.8, d * 0.62 - tilt, look.z + Math.cos(a) * d * 0.8); if (time < 0.1) camera.position.copy(p).multiplyScalar(1.7); camera.position.lerp(p, Math.min(1, dt * 2)); camera.lookAt(look);
      lamp.color.set('#ffcf7a').multiplyScalar(0.8 + Math.sin(time * 1.7) * 0.2);
      let n = 0;
      for (const [i, t] of tracks.entries()) { const f = now.flows.find((x) => `${x.from}>${x.to}` === t.key), many = f ? 1 + Math.round((f.n / top) * 2) : 0; for (let k = 0; k < many && n < TRAINS; k++) { const u = (time * 1.15 / t.length + k / many + i * 0.37) % 1; t.curve.getPointAt(u, p); t.curve.getTangentAt(u, tangent); q.setFromAxisAngle(up, Math.atan2(tangent.x, tangent.z)); p.y += 0.13; const e = clamp(Math.min(u, 1 - u) * 12); m.compose(p, q, s.set(1, 1, e)); trains.setMatrixAt(n, m); trains.setColorAt(n++, ink.set(k % 3 === 1 ? '#5cc8ec' : k % 3 === 2 ? '#b9dd6a' : '#ffb945')); } }
      trains.count = n; trains.instanceMatrix.needsUpdate = true; if (trains.instanceColor) trains.instanceColor.needsUpdate = true;
      for (const [i, x] of areas.entries()) {
        const own = now.areas.find((y) => y.id === x.id) ?? x, wait = own.waiting ?? 0, all = Math.min(MAX, wait + (own.moving ?? 0)), was = height.get(x.id)!, is = was + (all - was) * Math.min(1, dt * 2.4), o = at.get(x.id)!; height.set(x.id, is);
        for (let k = 0; k < MAX; k++) { const on = clamp(is - k); if (on <= 0.01) { tower.setMatrixAt(i * MAX + k, gone); continue; } q.setFromAxisAngle(up, k * 0.35 + i); m.compose(p.set(o.x, 0.2 + k * 0.285 + (1 - on) * 1.6, o.z), q, s.setScalar(on)); tower.setMatrixAt(i * MAX + k, m); tower.setColorAt(i * MAX + k, ink.set(k < Math.min(wait, MAX) ? '#ffa91f' : '#1fa9d6')); }
        const ring = rings.get(x.id)!, hot = now.picked === x.id; ring.scale.setScalar((hot ? 1.35 : 1) + (wait ? Math.sin(time * 3 + i) * 0.07 : 0)); (ring.material as THREE.MeshBasicMaterial).color.set(hot ? '#ffa91f' : own.live === false ? '#8a6b80' : '#fbf1f7');
        const tag = now.labels.get(x.id); if (tag) { v.set(o.x, 0.75 + is * 0.285, o.z).project(camera); const w = host.clientWidth, half = tag.offsetWidth / 2; tag.style.transform = `translate(${clamp(((v.x + 1) / 2) * w, half + 4, Math.max(half + 4, w - half - 4))}px, ${((1 - v.y) / 2) * host.clientHeight}px) translate(-50%, -100%)`; }
      }
      tower.instanceMatrix.needsUpdate = true; if (tower.instanceColor) tower.instanceColor.needsUpdate = true;
    },
  };
};
