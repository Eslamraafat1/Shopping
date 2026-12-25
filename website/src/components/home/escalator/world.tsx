import { useEffect, useMemo, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { figures, type Figure } from '../crowd/figures';
import { ease, mix, span } from '../stage';

export interface Ride { at: number; lost: number }
const W = 1.9, H = 0.46, D = 0.78, N = 26, hues = ['#ffa91f', '#1fa9d6', '#a3cb4b', '#e86aa8', '#ffa91f'];
/** The stairs never end: they slide by one step and start again, so any amount of scrolling is one ride. */
function Stairs({ people, ride, rtl, dark }: { people: Figure[]; ride: Ride; rtl: boolean; dark: boolean }) {
  const { camera, size, scene } = useThree(), root = useRef<THREE.Group>(null), steps = useRef<THREE.InstancedMesh>(null), lips = useRef<THREE.InstancedMesh>(null), man = useRef<THREE.Group>(null), belts = useRef<THREE.Mesh[]>([]), s = useRef({ at: 0, v: 0, y: 0, lean: 0 });
  const made = useMemo(() => {
    const groove = document.createElement('canvas'); groove.width = 256; groove.height = 8; const g = groove.getContext('2d')!; for (let x = 0; x < 256; x += 8) { g.fillStyle = '#b9bfc2'; g.fillRect(x, 0, 5, 8); g.fillStyle = '#4d4654'; g.fillRect(x + 5, 0, 3, 8); } const map = new THREE.CanvasTexture(groove); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const step = new THREE.BoxGeometry(W, H, D), lip = new THREE.BoxGeometry(W + 0.01, 0.05, 0.06), hero = people.find((p) => p.hold)!, len = 40, ang = Math.atan2(H, D);
    const wall = new THREE.PlaneGeometry(60, 40), tile = document.createElement('canvas'); tile.width = tile.height = 128; const c = tile.getContext('2d')!; c.fillStyle = dark ? '#173746' : '#dceff5'; c.fillRect(0, 0, 128, 128); c.strokeStyle = dark ? '#0b1b24' : '#a9ced9'; c.lineWidth = 5; c.strokeRect(0, 0, 128, 128); const tiles = new THREE.CanvasTexture(tile); tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(60, 40); tiles.colorSpace = THREE.SRGBColorSpace; tiles.anisotropy = 8;
    return { map, step, lip, hero: hero.geometry, len, ang, wall, tiles };
  }, [people, dark]);
  const mats = useMemo(() => ({ side: new THREE.MeshLambertMaterial({ color: dark ? '#5b5266' : '#8d8794' }), tread: new THREE.MeshLambertMaterial({ map: made.map }), lip: new THREE.MeshLambertMaterial({ color: '#ffffff' }) }), [made, dark]);
  useEffect(() => { scene.background = new THREE.Color(dark ? '#0f2530' : '#cfe9f2'); }, [scene, dark]);
  useFrame((_, raw) => {
    const dt = Math.min(0.05, raw), q = s.current, last = q.at; q.at += (ride.at - q.at) * Math.min(1, dt * 6); q.v = mix(q.v, (q.at - last) / Math.max(dt, 0.001), 0.2); q.lean = mix(q.lean, ride.lost, dt * 6);
    const every = 4, travel = q.at * every, frac = travel - Math.floor(travel), base = Math.floor(travel), m = new THREE.Matrix4(), col = new THREE.Color();
    for (let i = 0; i < N; i++) { const k = i - 9, y = (k - frac) * H, z = -(k - frac) * D; m.makeTranslation(0, y - H / 2, z); steps.current!.setMatrixAt(i, m); m.makeTranslation(0, y - 0.025, z + D / 2 - 0.02); lips.current!.setMatrixAt(i, m); const level = (((base + k) % every) + every) % every === 0; const id = Math.round((base + k) / every); lips.current!.setColorAt(i, level && id >= 0 && id < 5 ? col.set(hues[id]!) : col.set('#e8ecec')); }
    steps.current!.instanceMatrix.needsUpdate = lips.current!.instanceMatrix.needsUpdate = true; if (lips.current!.instanceColor) lips.current!.instanceColor.needsUpdate = true;
    // The rider stands on the step that is passing under them then lifts a foot to the next one.
    const up = ease(span(frac, 0.6, 1)), off = up - frac; man.current!.position.set(0.05, off * H + Math.sin(up * Math.PI) * 0.09, -off * D + 0.02); made.tiles.offset.y = travel * 0.12; man.current!.rotation.set(q.lean * 0.14 - Math.min(0.08, Math.abs(q.v) * 0.03), Math.PI - 0.35, Math.sin(travel * 3) * 0.012);
    belts.current.forEach((b) => { const mt = b.material as THREE.MeshLambertMaterial; if (mt.map) mt.map.offset.x = travel * 0.5; });
    const wide = size.width > 760, side = rtl ? 1 : -1; camera.position.set(side * (wide ? 3.6 : 2.6), wide ? 2.5 : 3, wide ? 5.6 : 8.2); camera.lookAt(wide ? side * 1.05 : 0, wide ? 0.95 : 0.1, -0.4); (camera as THREE.PerspectiveCamera).fov = 34; camera.updateProjectionMatrix();
  });
  return (
    <group ref={root}>
      <hemisphereLight args={[dark ? '#bcd9ff' : '#ffffff', dark ? '#3a2036' : '#b09cb4', dark ? 1.5 : 2.2]} /><directionalLight position={[-4 * (rtl ? -1 : 1), 7, 5]} intensity={dark ? 1.6 : 2.2} color={dark ? '#ffd9a8' : '#fff0d8'} />
      <mesh geometry={made.wall} position={[0, 4, -9]}><meshBasicMaterial map={made.tiles} /></mesh>
      <instancedMesh ref={steps} args={[made.step, undefined, N]} material={[mats.side, mats.side, mats.tread, mats.side, mats.tread, mats.side]} frustumCulled={false} />
      <instancedMesh ref={lips} args={[made.lip, mats.lip, N]} frustumCulled={false} />
      {[-1, 1].map((x) => <group key={x} rotation={[made.ang, 0, 0]} position={[x * (W / 2 + 0.14), 0, 0]}><mesh position={[0, -0.35, 0]}><boxGeometry args={[0.2, 0.75, made.len]} /><meshLambertMaterial color={dark ? '#efa3d2' : '#6a1b52'} /></mesh><mesh position={[0, 0.42, 0]}><boxGeometry args={[0.05, 0.85, made.len]} /><meshLambertMaterial color={dark ? '#8fd3ea' : '#ffffff'} transparent opacity={0.28} depthWrite={false} /></mesh><mesh ref={(e) => { if (e) belts.current[x < 0 ? 0 : 1] = e; }} position={[0, 0.88, 0]} rotation={[Math.PI / 2, 0, 0]}><capsuleGeometry args={[0.085, made.len, 6, 14]} /><meshLambertMaterial color="#2b0f25" /></mesh></group>)}
      <group ref={man}><Body geometry={made.hero} dark={dark} /><mesh position={[0, 1.04, 0.36]}><boxGeometry args={[0.34, 0.23, 0.27]} /><meshLambertMaterial color="#d39a45" /></mesh><mesh position={[0, 1.04, 0.36]}><boxGeometry args={[0.07, 0.235, 0.275]} /><meshLambertMaterial color="#ffa91f" /></mesh></group>
    </group>
  );
}
function Body({ geometry, dark }: { geometry: THREE.BufferGeometry; dark: boolean }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({ vertexColors: true, uniforms: { d: { value: dark ? 0.8 : 1 } }, vertexShader: 'varying vec3 c,n;void main(){c=color*color;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float d;varying vec3 c,n;void main(){vec3 N=normalize(n);float l=smoothstep(-.3,.8,dot(N,normalize(vec3(-.4,.7,.6))));gl_FragColor=vec4(c*mix(vec3(.45,.38,.55),vec3(1.12,1.04,.94),l)*d,1.);\n#include <colorspace_fragment>\n}' }), [dark]);
  return <mesh geometry={geometry} material={mat} scale={1 / 16000} />;
}
export function open(box: HTMLElement, ride: Ride, rtl: boolean): () => void {
  const root = createRoot(box); let dead = false;
  const draw = (people: Figure[]) => root.render(<Canvas dpr={[1, 1.75]} gl={{ antialias: true, powerPreference: 'high-performance' }} frameloop={seen ? 'always' : 'never'}><Stairs people={people} ride={ride} rtl={rtl} dark={document.documentElement.dataset.theme === 'dark'} /></Canvas>);
  let seen = false, people: Figure[] | undefined; const see = new IntersectionObserver(([e]) => { seen = !!e?.isIntersecting; if (people) draw(people); }); see.observe(box); const theme = new MutationObserver(() => { if (people) draw(people); }); theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  void figures().then((f) => { if (!dead) { people = f; draw(f); } });
  return () => { dead = true; see.disconnect(); theme.disconnect(); root.unmount(); };
}
