import { useEffect, useMemo, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ease, mix, span } from '../stage';

type State = { p: number };
interface Figure { hold: boolean; skirt: boolean; geometry: THREE.BufferGeometry }
async function figures(): Promise<Figure[]> {
  const raw = await (await fetch('/models/crowd.bin')).arrayBuffer(), n = new DataView(raw).getUint32(0, true), start = 4 + n;
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n))) as { hold: boolean; skirt: boolean; v: number; i: number; pos: number; nor: number; col: number; idx: number }[];
  return head.map((h) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(raw, start + h.pos, h.v * 3), 3, false)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(raw, start + h.nor, h.v * 3), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(raw, start + h.col, h.v * 3), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(raw, start + h.idx, h.i), 1)); return { hold: h.hold, skirt: h.skirt, geometry: g }; });
}
/** The same lines as the rendered still, so one becomes the other. */
const lanes: [number, number][][] = [
  [[-19, 3.2], [-4.6, 3.2], [-1.2, -0.2], [4, -0.2], [7.4, -3.6], [19, -3.6]], [[-19, -3.4], [-6.4, -3.4], [-3, 0], [0.8, 3.8], [19, 3.8]], [[-8.8, -17], [-8.8, -5.4], [-4.4, -1], [-4.4, 9]], [[8.8, -17], [8.8, -1.6], [4.6, 2.6], [4.6, 9]], [[1.8, -17], [1.8, -4.4], [-1.6, -1], [-1.6, 9]],
];
const tint = ['#6a1b52', '#ffa91f', '#1fa9d6', '#a3cb4b', '#6a1b52'], night = ['#efa3d2', '#ffb945', '#5cc8ec', '#b9dd6a', '#efa3d2'];
const paths = lanes.map((pts) => { const seg: { a: [number, number]; d: [number, number]; from: number; len: number }[] = []; let sum = 0; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1]!, pts[i]!], len = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push({ a, d: [(b[0] - a[0]) / len, (b[1] - a[1]) / len], from: sum, len }); sum += len; } return { seg, len: sum }; });
/** Where someone is after walking `s` along lane `k`, a little to the side, turning smoothly at the bends. */
function at(k: number, s: number, side: number, out: { x: number; z: number; r: number }): void {
  const { seg, len } = paths[k]!, u = ((s % len) + len) % len; let i = seg.findIndex((g) => u < g.from + g.len); if (i < 0) i = seg.length - 1; const g = seg[i]!, t = u - g.from, near = 0.7; let [dx, dz] = g.d;
  const other = t < near && i > 0 ? seg[i - 1]!.d : g.len - t < near && i < seg.length - 1 ? seg[i + 1]!.d : null; if (other) { const w = 0.5 - (t < near && i > 0 ? t : g.len - t) / near / 2; dx = mix(dx, other[0], w); dz = mix(dz, other[1], w); }
  const l = Math.hypot(dx, dz); dx /= l; dz /= l; out.x = g.a[0] + g.d[0] * t - dz * side; out.z = g.a[1] + g.d[1] * t + dx * side; out.r = Math.atan2(dx, dz);
}
const sunDir = new THREE.Vector3(-0.66, 0.52, 0.55).normalize();
const walkGLSL = `uniform float time;attribute vec4 gait;/* phase, pace, skirt, hold */
vec3 stepOut(vec3 p){float a=time*gait.y+gait.x;float side=sign(p.x);float leg=smoothstep(.8,.12,p.y);float w=mix(1.,.42,gait.z)*smoothstep(0.,.03,abs(p.x));float sw=sin(a)*side*.52*leg*w;p.z+=sin(sw)*(.8-p.y);p.y+=max(0.,-cos(a)*side)*.07*leg*w;
if(gait.w<.5){float arm=smoothstep(.17,.23,abs(p.x))*smoothstep(1.22,1.,p.y)*smoothstep(.55,.7,p.y);p.z-=sin(a)*side*arm*(1.24-p.y)*.55;}p.y+=abs(cos(a))*.018;return p;}`;

function Crowd({ kinds, state, dark, count }: { kinds: Figure[]; state: State; dark: boolean; count: number }) {
  const { camera, scene, gl } = useThree(), group = useRef<THREE.Group>(null), pointer = useRef(new THREE.Vector3(0, -50, 0));
  const made = useMemo(() => {
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const uniforms = { time: { value: 0 }, sun: { value: sunDir }, lit: { value: new THREE.Color() }, shade: { value: new THREE.Color() }, fog: { value: new THREE.Color() }, scale: { value: 1 / 16000 } };
    const people = Array.from({ length: count }, (_, i) => ({ lane: i % 5, s: rnd() * 60, side: (rnd() - 0.5) * 2, v: 0.75 + rnd() * 0.5, way: rnd() < 0.36 ? -1 : 1, kind: i === 0 ? kinds.findIndex((x) => x.hold) : Math.floor(rnd() * kinds.length), phase: rnd() * 6.28, big: 0.95 + rnd() * 0.12, gift: rnd(), has: 0, slot: 0 }));
    // The one we end up walking beside: on the long front lane, alone on that side, carrying.
    Object.assign(people[0]!, { lane: 0, s: 9, side: 0.1, v: 0.85, way: 1, big: 1.05, gift: 0 });
    const body = new THREE.ShaderMaterial({ uniforms, vertexShader: `${walkGLSL}uniform float scale;varying vec3 c,n;varying float d;void main(){vec3 p=stepOut(position*scale);vec4 w=instanceMatrix*vec4(p,1.);n=normalize(mat3(instanceMatrix)*normal);c=color*color;vec4 e=viewMatrix*w;d=-e.z;gl_Position=projectionMatrix*e;}`, fragmentShader: 'uniform vec3 sun,lit,shade,fog;varying vec3 c,n;varying float d;void main(){vec3 N=normalize(n);float l=smoothstep(-.25,.75,dot(N,sun));float sky=.5+.5*N.y;vec3 o=c*mix(shade*(.62+.5*sky),lit,l);o=mix(o,fog,smoothstep(17.,34.,d));gl_FragColor=vec4(o,1.);\n#include <colorspace_fragment>\n}', vertexColors: true });
    // Shadows are the same people pressed flat along the sun, drawn once per pixel.
    const shadow = new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: `${walkGLSL}uniform float scale;uniform vec3 sun;void main(){vec4 w=instanceMatrix*vec4(stepOut(position*scale),1.);w.xz-=sun.xz/sun.y*max(0.,w.y);w.y=.045;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: 'void main(){gl_FragColor=vec4(.17,.05,.2,.34);}' });
    const meshes = kinds.map((k, i) => { const list = people.filter((x) => x.kind === i), g = k.geometry; list.forEach((x, j) => { x.slot = j; }); g.setAttribute('gait', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((x) => [x.phase, 7.6 * x.v * (k.skirt ? 1.1 : 1), k.skirt ? 1 : 0, k.hold ? 1 : 0])), 4)); const a = new THREE.InstancedMesh(g, body, Math.max(1, list.length)), b = new THREE.InstancedMesh(g, shadow, Math.max(1, list.length)); a.count = b.count = list.length; b.instanceMatrix = a.instanceMatrix; a.frustumCulled = b.frustumCulled = false; b.renderOrder = 3; a.renderOrder = 4; return [a, b] as const; });
    const holders = people.filter((x) => kinds[x.kind]!.hold), boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.2, 0.24), new THREE.ShaderMaterial({ uniforms, vertexShader: 'varying vec3 n;varying vec3 q;void main(){q=position;n=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 sun,lit,shade;varying vec3 n,q;void main(){vec3 c=vec3(.76,.5,.2);if(abs(q.x)<.03)c=vec3(1.,.4,.015);if(length(q.xy)<.045&&q.z>.1)c=vec3(.14,.01,.085);if(length(q.xz)<.045&&q.y>.09)c=vec3(.14,.01,.085);gl_FragColor=vec4(c*mix(shade,lit,smoothstep(-.2,.8,dot(normalize(n),sun))),1.);\n#include <colorspace_fragment>\n}' }), holders.length), dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffa91f' }), holders.length), rims = new THREE.InstancedMesh(new THREE.SphereGeometry(0.26, 20, 14), new THREE.MeshBasicMaterial({ color: '#2b0f25', side: THREE.BackSide }), holders.length);
    for (const m of [boxes, dots, rims]) { m.frustumCulled = false; m.renderOrder = 5; }
    // Every lane starts as seven faint, scattered traces and gathers into one thick line.
    const lineU = { p: { value: 0 }, time: uniforms.time, faint: { value: new THREE.Color() } };
    const ribbons = lanes.map((pts, k) => { const pos: number[] = [], nor: number[] = [], info: number[] = [], idx: number[] = []; const path = paths[k]!; for (let r = 0; r < 7; r++) { const off = (r - 3) / 3; pts.forEach((q, i) => { const a = path.seg[Math.max(0, i - 1)]!.d, b = path.seg[Math.min(path.seg.length - 1, i)]!.d, nx = -(a[1] + b[1]) / 2, nz = (a[0] + b[0]) / 2, l = nx * nx + nz * nz; for (const s of [-1, 1]) { pos.push(q[0], 0.02 + k * 0.003, q[1]); nor.push(nx / l, 0, nz / l); info.push(off, s, path.seg[i]?.from ?? path.len); } if (i > 0) { const n = pos.length / 3; idx.push(n - 4, n - 3, n - 2, n - 3, n - 1, n - 2); } }); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('info', new THREE.Float32BufferAttribute(info, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...lineU, c: { value: new THREE.Color() } }, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: 'attribute vec3 info;uniform float p;varying float s,o;void main(){s=info.z;o=info.x;float spread=mix(1.05,.128,p);float half_=mix(.022,.026,p);vec3 q=position+normal*(info.x*spread+info.y*half_);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}', fragmentShader: 'uniform float p,time;uniform vec3 c,faint;varying float s,o;void main(){float run=fract(s*.09-time*.06+o*1.7);float a=mix(.25+.6*smoothstep(.45,1.,run),1.,p);gl_FragColor=vec4(mix(faint,c,p),a);\n#include <colorspace_fragment>\n}' })); m.renderOrder = 2; m.frustumCulled = false; return m; });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 70).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, fog: uniforms.fog }, vertexShader: 'varying vec3 w;varying float d;void main(){w=position;vec4 e=viewMatrix*vec4(position,1.);d=-e.z;gl_Position=projectionMatrix*e;}', fragmentShader: 'varying vec3 w;varying float d;uniform vec3 a,b,fog;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}void main(){vec2 q=w.xz/.62;vec2 f=abs(fract(q)-.5);float e=max(f.x,f.y),px=fwidth(q.x)+fwidth(q.y)*.5;float g=smoothstep(.47-px,.47+px,e)*clamp(1.2-px*2.,.0,1.);vec3 c=a*(.955+.09*h(floor(q)));c=mix(c,b,g*.8);c=mix(c,fog,smoothstep(17.,34.,d));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); floor.renderOrder = 1;
    const ring = (x: number, z: number) => { const g = new THREE.Group(); const a = new THREE.Mesh(new THREE.CircleGeometry(0.36, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2b0f25', transparent: true })), b = new THREE.Mesh(new THREE.CircleGeometry(0.23, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true })); a.position.set(x, 0.042, z); b.position.set(x, 0.044, z); a.renderOrder = b.renderOrder = 2; g.add(a, b); return g; };
    const rings = [[-4.4, 3], [1.8, -4.4], [8.8, -3.6], [4.6, 3.8], [-1.6, 1.4], [-8.8, -3.4]].map(([x, z]) => ring(x!, z!));
    return { uniforms, lineU, people, meshes, holders, boxes, dots, rims, ribbons, floor, rings };
  }, [kinds, count]);
  useEffect(() => { const g = group.current; if (!g) return; g.add(made.floor, ...made.ribbons, ...made.rings, ...made.meshes.flat(), made.boxes, made.dots, made.rims); return () => { g.clear(); for (const m of [made.floor, ...made.ribbons, ...made.meshes.flat(), made.boxes, made.dots, made.rims]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }; }, [made]);
  useEffect(() => {
    const set = (c: THREE.Color, v: string) => c.set(v), u = made.uniforms, f = made.floor.material as THREE.ShaderMaterial;
    set(u.lit.value, dark ? '#ffd9a8' : '#fff4e4'); u.lit.value.multiplyScalar(dark ? 0.78 : 1.12); set(u.shade.value, dark ? '#6f4f86' : '#b7a0c8'); set(u.fog.value, dark ? '#1a0b17' : '#eff3f1'); set(f.uniforms.a!.value as THREE.Color, dark ? '#4a2b48' : '#dfe6e2'); set(f.uniforms.b!.value as THREE.Color, dark ? '#24101f' : '#aab8b1'); set(made.lineU.faint.value, dark ? '#a486a3' : '#8a7286');
    made.ribbons.forEach((m, i) => set((m.material as THREE.ShaderMaterial).uniforms.c!.value as THREE.Color, (dark ? night : tint)[i]!)); scene.background = u.fog.value;
  }, [made, dark, scene]);
  useEffect(() => { const el = gl.domElement.closest('section')!, ray = new THREE.Raycaster(), v = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); const move = (e: PointerEvent) => { const r = gl.domElement.getBoundingClientRect(); v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(v, camera); ray.ray.intersectPlane(plane, pointer.current); }; el.addEventListener('pointermove', move, { passive: true }); return () => el.removeEventListener('pointermove', move); }, [camera, gl]);
  const tmp = useMemo(() => ({ o: { x: 0, z: 0, r: 0 }, m: new THREE.Matrix4(), q: new THREE.Quaternion(), y: new THREE.Vector3(0, 1, 0), p: new THREE.Vector3(), s: new THREE.Vector3(), look: new THREE.Vector3(), eye: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), smooth: 0 }), []);
  useFrame((_, raw) => {
    const dt = Math.min(0.05, raw), T = tmp, m = made; T.smooth += (state.p - T.smooth) * Math.min(1, dt * 7); const p = T.smooth; m.uniforms.time.value += dt; m.lineU.p.value = ease(span(p, 0.08, 0.45));
    for (const r of m.rings) r.scale.setScalar(1);
    let h = 0; const lead = m.people[0]!;
    for (const x of m.people) {
      x.s += x.v * x.way * dt; const lane = paths[x.lane]!; if (x !== lead) { if (x.s > lane.len) x.s -= lane.len; if (x.s < 0) x.s += lane.len; } else if (x.s > 24) x.s = 9;
      at(x.lane, x.s, x.side, T.o); const near = x !== lead && p > 0.6 ? Math.hypot(T.o.x - T.eye.x, T.o.z - T.eye.z) : 9, size = x.big * ease(span(near, 0.9, 1.9)); T.p.set(T.o.x, 0.03, T.o.z); T.q.setFromAxisAngle(T.y, T.o.r + (x.way < 0 ? Math.PI : 0)); T.s.setScalar(Math.max(0.0001, size)); T.m.compose(T.p, T.q, T.s); m.meshes[x.kind]![0].setMatrixAt(x.slot, T.m);
      if (x === lead) { T.a.copy(T.p); }
      if (kinds[x.kind]!.hold) {
        const close = Math.hypot(T.o.x - pointer.current.x, T.o.z - pointer.current.z) < 1.5; if (close || p * 1.5 > x.gift + 0.12 || x === lead && p > 0.1) x.has = Math.min(1, x.has + dt * 3); const k = ease(x.has), flat = ease(span(p, 0.5, 0.68)), f = T.o.r + (x.way < 0 ? Math.PI : 0);
        T.p.set(T.o.x + Math.sin(f) * 0.34 * x.big, 0.03 + 1.02 * x.big, T.o.z + Math.cos(f) * 0.34 * x.big); T.s.setScalar(Math.max(0.0001, k * flat * size)); T.m.compose(T.p, T.q, T.s); m.boxes.setMatrixAt(h, T.m); T.p.y += 0.12; T.s.setScalar(Math.max(0.0001, k * (1 - flat) * 1.12)); T.m.compose(T.p, T.q, T.s); m.dots.setMatrixAt(h, T.m); m.rims.setMatrixAt(h, T.m); h++;
      }
    }
    for (const [a] of m.meshes) a.instanceMatrix.needsUpdate = true; m.boxes.instanceMatrix.needsUpdate = m.dots.instanceMatrix.needsUpdate = m.rims.instanceMatrix.needsUpdate = true;
    // The camera leaves the ceiling, passes over the network and lands beside the lead walker.
    const down = ease(span(p, 0.42, 0.98)), tall = (camera as THREE.PerspectiveCamera).aspect < 0.8; T.eye.set(0, 11.2, 11.4); T.look.set(0, 0, -0.6); T.b.set(T.a.x + (tall ? 1.3 : 1.05), 1.5, T.a.z + (tall ? 3.5 : 2.7)); T.eye.lerp(T.b, down); T.b.set(T.a.x + (tall ? 0.15 : -0.35), 1.12, T.a.z - 0.4); T.look.lerp(T.b, ease(span(p, 0.36, 0.86)));
    camera.position.copy(T.eye); camera.lookAt(T.look);
  });
  return <group ref={group} />;
}
/** Tells React when the scene is on screen, so a hidden canvas costs nothing. */
function Frames({ on }: { on: { seen: boolean; set?: () => void } }) { const set = useThree((s) => s.setFrameloop); useEffect(() => { on.set = () => set(on.seen && !document.hidden ? 'always' : 'never'); on.set(); }, [on, set]); return null; }
function Ready({ box }: { box: HTMLElement }) { const n = useRef(0); useFrame(() => { if (++n.current === 3) box.dataset.ready = '1'; }); return null; }

export function open(box: HTMLElement, state: State, section: HTMLElement): () => void {
  const host = document.createElement('div'); host.style.cssText = 'position:absolute;inset:0'; box.append(host); const root = createRoot(host), on: { seen: boolean; set?: () => void } = { seen: true }; let dead = false, kinds: Figure[] | null = null;
  const small = innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) < 6, draw = () => { if (kinds && !dead) root.render(<Canvas dpr={[1, small ? 1.4 : 1.6]} camera={{ fov: 31, near: 0.1, far: 60, position: [0, 11.2, 11.4] }} gl={{ antialias: true, stencil: true, powerPreference: 'high-performance' }} flat><Frames on={on} /><Crowd kinds={kinds} state={state} dark={document.documentElement.dataset.theme === 'dark'} count={innerWidth < 768 ? 150 : small ? 220 : 300} /><Ready box={box} /></Canvas>); };
  void figures().then((k) => { kinds = k; draw(); }); const theme = new MutationObserver(draw); theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  const see = new IntersectionObserver(([e]) => { on.seen = !!e?.isIntersecting; on.set?.(); }); see.observe(section); const vis = () => on.set?.(); document.addEventListener('visibilitychange', vis);
  return () => { dead = true; see.disconnect(); theme.disconnect(); document.removeEventListener('visibilitychange', vis); delete box.dataset.ready; root.unmount(); host.remove(); };
}
