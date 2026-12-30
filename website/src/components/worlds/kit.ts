import * as THREE from 'three';
import { figures } from '@/components/home/crowd/figures';

/** What a page may tell its world while it runs. Each world reads only the fields it knows. */
export interface Data { name?: string; colour?: string; face?: number; brake?: boolean; words?: string[]; rtl?: boolean; label?: HTMLElement | null; onStop?: () => void; onTurn?: () => void }
export interface Kit { scene: THREE.Scene; camera: THREE.PerspectiveCamera; canvas: HTMLCanvasElement; host: HTMLElement; data: Data; small: boolean; /** -1 to 1 across and up; `on` while a mouse or finger is over the picture. */ pointer: { x: number; y: number; on: boolean } }
export interface Scene { frame: (dt: number, time: number, p: number) => void; theme?: (dark: boolean) => void; shape?: (aspect: number) => void }
export type Build = (k: Kit) => Scene | Promise<Scene>;

export const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
export const span = (x: number, a: number, b: number): number => clamp((x - a) / (b - a));
export const ease = (x: number): number => x * x * (3 - 2 * x);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** The same "random" numbers every time, so a scene always looks the way it was checked. */
export function scatter(seed: number): () => number { let n = seed; return () => { n = (n * 16807) % 2147483647; return n / 2147483647; }; }

/** Starts one world inside `host`. It draws only while it is on screen and the tab is open, and cleans everything up when it ends. */
export function open(host: HTMLElement, section: HTMLElement, build: Build, data: Data): () => void {
  const small = innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) < 6;
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 0.1, 160), canvas = gl.domElement;
  gl.setPixelRatio(Math.min(devicePixelRatio, small ? 1.4 : 1.6)); canvas.style.cssText = 'display:block;width:100%;height:100%'; canvas.setAttribute('aria-hidden', 'true'); host.append(canvas);
  const pointer = { x: 0, y: 0, on: false }, k: Kit = { scene, camera, canvas, host, data, small, pointer };
  let world: Scene | undefined, dead = false, seen = false, id = 0, last = 0, time = 0, p = -1, frames = 0;
  const loop = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)), goal = parseFloat(section.style.getPropertyValue('--p') || '1'); last = now; time += dt; p = p < 0 ? goal : p + (goal - p) * Math.min(1, dt * 7);
    world!.frame(dt, time, p); gl.render(scene, camera); if (++frames === 2) host.dataset.ready = ''; id = requestAnimationFrame(loop);
  };
  const sync = () => { const go = !!world && seen && !document.hidden; if (go && !id) { last = performance.now(); id = requestAnimationFrame(loop); } else if (!go && id) { cancelAnimationFrame(id); id = 0; } };
  const fit = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; gl.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); world?.shape?.(camera.aspect); if (world && !id) gl.render(scene, camera); };
  const move = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1; pointer.y = 1 - ((e.clientY - r.top) / r.height) * 2; pointer.on = true; }, out = () => { pointer.on = false; };
  const theme = () => world?.theme?.(document.documentElement.dataset.theme === 'dark');
  const see = new IntersectionObserver(([e]) => { seen = !!e?.isIntersecting; sync(); }), size = new ResizeObserver(fit), look = new MutationObserver(theme);
  section.addEventListener('pointermove', move, { passive: true }); section.addEventListener('pointerleave', out); document.addEventListener('visibilitychange', sync);
  void Promise.resolve(build(k)).then((w) => { if (dead) { free(scene); return; } world = w; theme(); fit(); size.observe(host); see.observe(host); look.observe(document.documentElement, { attributeFilter: ['data-theme'] }); });
  return () => { dead = true; cancelAnimationFrame(id); see.disconnect(); size.disconnect(); look.disconnect(); section.removeEventListener('pointermove', move); section.removeEventListener('pointerleave', out); document.removeEventListener('visibilitychange', sync); delete host.dataset.ready; free(scene); gl.dispose(); gl.forceContextLoss(); canvas.remove(); };
}
/** Bodies are shared between scenes and pages, so they are the one thing left alone here. */
function free(scene: THREE.Scene): void {
  scene.traverse((o) => { const m = o as THREE.Mesh; if ((o as THREE.Points).isPoints) { const q = o as THREE.Points; q.geometry.dispose(); (q.material as THREE.Material).dispose(); return; } if (!m.isMesh) return; if (!m.geometry.userData.shared) m.geometry.dispose(); for (const x of [m.material].flat()) { const map = (x as THREE.MeshBasicMaterial).map; map?.dispose(); x.dispose(); } });
}

const walk = `attribute vec4 gait;/* phase, skirt, hold, how much they move */
vec3 stepOut(vec3 p){float a=gait.x,side=sign(p.x),leg=smoothstep(.8,.12,p.y),w=mix(1.,.42,gait.y)*smoothstep(0.,.03,abs(p.x));float sw=sin(a)*side*.52*leg*w*gait.w;p.z+=sin(sw)*(.8-p.y);p.y+=max(0.,-cos(a)*side)*.07*leg*w*gait.w;
if(gait.z<.5){float arm=smoothstep(.17,.23,abs(p.x))*smoothstep(1.22,1.,p.y)*smoothstep(.55,.7,p.y);p.z-=sin(a)*side*arm*(1.24-p.y)*.55*gait.w;}p.y+=abs(cos(a))*.018*gait.w;return p;}`;
export interface People { count: number; holds: (i: number) => boolean; set: (i: number, x: number, z: number, turn: number, phase: number, moves: number, size?: number) => void; done: () => void; theme: (dark: boolean) => void }
/** The clay people of the home page, any number of them, each placed and stepped by hand. */
export async function people(scene: THREE.Scene, count: number, seed = 5): Promise<People> {
  const kinds = await figures(), rnd = scatter(seed), who = Array.from({ length: count }, () => Math.floor(rnd() * kinds.length)), slot: number[] = [], uniforms = { lit: { value: new THREE.Color() }, shade: { value: new THREE.Color() } };
  const body = new THREE.ShaderMaterial({ uniforms, vertexColors: true, vertexShader: `${walk}varying vec3 c,n;void main(){vec4 w=instanceMatrix*vec4(stepOut(position/16000.),1.);n=normalize(mat3(instanceMatrix)*normal);c=color*color;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: 'uniform vec3 lit,shade;varying vec3 c,n;void main(){vec3 N=normalize(n);float l=smoothstep(-.25,.75,dot(N,normalize(vec3(-.45,.8,.5))));gl_FragColor=vec4(c*mix(shade*(.72+.4*N.y),lit,l),1.);\n#include <colorspace_fragment>\n}' });
  const sets = kinds.map((f, i) => { const n = who.reduce((a, w, j) => { if (w !== i) return a; slot[j] = a; return a + 1; }, 0), g = new THREE.BufferGeometry(); g.index = f.geometry.index; for (const a of ['position', 'normal', 'color']) g.setAttribute(a, f.geometry.getAttribute(a)); g.userData.shared = true; const gait = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 4), 4); gait.setUsage(THREE.DynamicDrawUsage); g.setAttribute('gait', gait); const m = new THREE.InstancedMesh(g, body, Math.max(1, n)); m.count = n; m.frustumCulled = false; scene.add(m); return { m, gait, f }; });
  const shade = new THREE.InstancedMesh(new THREE.CircleGeometry(0.42, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2b0f25', transparent: true, opacity: 0.2, depthWrite: false }), count); shade.frustumCulled = false; scene.add(shade);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), y = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), s = new THREE.Vector3();
  return {
    count, holds: (i) => kinds[who[i]!]!.hold,
    set: (i, x, z, turn, phase, moves, size = 1) => { const k = sets[who[i]!]!; m.compose(at.set(x, 0, z), q.setFromAxisAngle(y, turn), s.setScalar(size)); k.m.setMatrixAt(slot[i]!, m); k.gait.setXYZW(slot[i]!, phase, k.f.skirt ? 1 : 0, k.f.hold ? 1 : 0, moves); at.y = 0.02; m.compose(at, q, s); shade.setMatrixAt(i, m); },
    done: () => { for (const k of sets) { k.m.instanceMatrix.needsUpdate = true; k.gait.needsUpdate = true; } shade.instanceMatrix.needsUpdate = true; },
    theme: (dark) => { uniforms.lit.value.set(dark ? '#ffd9a8' : '#fff4e4').multiplyScalar(dark ? 0.86 : 1.12); uniforms.shade.value.set(dark ? '#7a5a92' : '#b7a0c8'); },
  };
}
/** Writing, pictures and plates painted on a canvas, for any side of any object. */
export function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const e = document.createElement('canvas'); e.width = w; e.height = h; draw(e.getContext('2d')!); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** The display face under the name the page gave it, for canvas text. */
export const face = (): string => getComputedStyle(document.documentElement).getPropertyValue('--font-changa') || 'sans-serif';
