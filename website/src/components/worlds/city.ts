import * as THREE from 'three';
import { ease, mix, scatter, span, type Build } from './kit';

/** An invented city: these are nobody's real tracks. Corners are cut at 45 degrees and rounded, like every line on this site. */
const ways: { c: string; y: number; pts: [number, number][]; stops: number[] }[] = [
  { c: '#ffa91f', y: 1.55, pts: [[-34, 15], [-19, 15], [-9, 5], [4, 5], [13, -4], [13, -15], [21, -23], [37, -23]], stops: [0.1, 0.27, 0.41, 0.52, 0.66, 0.8] }, { c: '#1fa9d6', y: 2.15, pts: [[-24, -32], [-24, -15], [-12, -3], [-12, 10], [-2, 20], [-2, 34]], stops: [0.22, 0.48, 0.62, 0.82] },
  { c: '#a4cf3f', y: 2.75, pts: [[36, 12], [20, 12], [10, 2], [-7, 2], [-18, -9], [-36, -9]], stops: [0.18, 0.4, 0.55, 0.78] }, { c: '#e27bbd', y: 3.35, pts: [[2, -34], [2, -20], [8, -14], [8, 9], [18, 19], [18, 34]], stops: [0.2, 0.44, 0.6, 0.84] },
];
function curve({ pts, y }: { pts: [number, number][]; y: number }): THREE.CurvePath<THREE.Vector3> {
  const path = new THREE.CurvePath<THREE.Vector3>(), v = (p: readonly [number, number]) => new THREE.Vector3(p[0], y, p[1]); let from = v(pts[0]!);
  for (let i = 1; i < pts.length; i++) { const b = v(pts[i]!); if (i === pts.length - 1) { path.add(new THREE.LineCurve3(from, b)); break; } const n = v(pts[i + 1]!), r = 2.4, a = b.clone().add(from.clone().sub(b).setLength(Math.min(r, from.distanceTo(b) / 2))), c = b.clone().add(n.clone().sub(b).setLength(r)); path.add(new THREE.LineCurve3(from, a)); path.add(new THREE.QuadraticBezierCurve3(a, b, c)); from = c; }
  return path;
}
const river = (z: number): number => -27 + Math.sin(z * 0.09) * 3.4;
const build: Build = (k) => {
  const rnd = scatter(21), lines = ways.map((w) => ({ ...w, path: curve(w) })), dots = lines.flatMap((w) => w.path.getSpacedPoints(120)), fog = { value: new THREE.Color() }, night = { value: 0 }, sun = 'normalize(vec3(-.5,.75,.42))';
  // The city keeps clear of its lines and of the river, and is taller towards the middle.
  const spots: { x: number; z: number; w: number; d: number; h: number; c: number }[] = [];
  for (let x = -40; x <= 40; x += 2.5) for (let z = -40; z <= 40; z += 2.5) { const near = Math.min(...dots.map((p) => Math.hypot(p.x - x, p.z - z))), wet = Math.abs(x - river(z)); if (near < 1.9 || wet < 4.6 || rnd() < 0.1) continue; const mid = Math.max(0, 1 - Math.hypot(x, z) / 34); spots.push({ x: x + (rnd() - 0.5) * 0.4, z: z + (rnd() - 0.5) * 0.4, w: 1.5 + rnd() * 0.65, d: 1.5 + rnd() * 0.65, h: (near < 3.2 ? 0.7 : 1.1) + rnd() * 1.6 + mid * rnd() * (near < 3.2 ? 1.2 : 5.4), c: rnd() }); }
  const homes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.ShaderMaterial({ uniforms: { fog, night }, vertexShader: `attribute float hue;varying vec3 q,n;varying float d,c;void main(){vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));q=position*s;n=normal;c=hue;vec4 e=viewMatrix*instanceMatrix*vec4(position,1.);d=-e.z;gl_Position=projectionMatrix*e;}`,
    fragmentShader: `uniform vec3 fog;uniform float night;varying vec3 q,n;varying float d,c;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
void main(){vec3 wall=c<.4?vec3(.8,.57,.35):c<.62?vec3(.88,.71,.5):c<.8?vec3(.7,.36,.23):c<.92?vec3(.86,.45,.36):vec3(.33,.58,.64);float l=.5+.5*dot(normalize(n),${sun});vec3 o=wall*mix(vec3(.5,.42,.6),vec3(1.08,1.02,.95),l);
if(n.y<.5){vec2 g=(abs(n.x)>.5?q.zy:q.xy)/vec2(.42,.52);vec2 f=abs(fract(g)-.5);float on=step(max(f.x*1.25,f.y),.3)*step(.4,q.y)*smoothstep(46.,30.,d),r=h(floor(g)+c*91.);o=mix(o,mix(vec3(.24,.16,.26),vec3(.5,.62,.7),r*.6),on*(1.-night)*.85);o=mix(o*mix(1.,.24,night),vec3(1.,.66,.2)*(r>.45?1.:.12),on*night);}else o*=mix(1.,.3,night);
o=mix(o,fog,smoothstep(34.,78.,d));gl_FragColor=vec4(o,1.);\n#include <colorspace_fragment>\n}` }), spots.length), m = new THREE.Matrix4();
  homes.geometry.setAttribute('hue', new THREE.InstancedBufferAttribute(new Float32Array(spots.map((s) => s.c)), 1)); spots.forEach((s, i) => homes.setMatrixAt(i, m.makeScale(s.w, s.h, s.d).setPosition(s.x, 0, s.z))); homes.frustumCulled = false; k.scene.add(homes);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { fog, night, time: { value: 0 } }, vertexShader: 'varying vec3 w;varying float d;void main(){w=position;vec4 e=viewMatrix*vec4(position,1.);d=-e.z;gl_Position=projectionMatrix*e;}', fragmentShader: `uniform vec3 fog;uniform float night,time;varying vec3 w;varying float d;void main(){float r=abs(w.x-(-27.+sin(w.z*.09)*3.4));vec3 c=vec3(.72,.6,.46);vec2 s=abs(fract((w.xz+1.25)/2.5)-.5);c=mix(c,vec3(.5,.4,.4),step(.4,max(s.x,s.y)));float ripple=.5+.5*sin(w.z*1.5+time*1.2+sin(w.x*.9)*.9);c=mix(c,vec3(.42,.56,.24),step(r,4.3));c=mix(c,mix(vec3(.05,.36,.55),vec3(.16,.52,.7),ripple*.5),step(r,3.6));c*=mix(vec3(1.),vec3(.23,.15,.32),night);c=mix(c,fog,smoothstep(34.,78.,d));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); k.scene.add(ground);
  const ink = new THREE.MeshBasicMaterial({ color: '#2b0f25', side: THREE.BackSide }), white = new THREE.MeshBasicMaterial({ color: '#ffffff' }), dark = new THREE.MeshBasicMaterial({ color: '#2b0f25' });
  const trains = lines.flatMap((w, i) => {
    const paintIt = new THREE.MeshBasicMaterial({ color: w.c }), len = Math.round(w.path.getLength()); k.scene.add(new THREE.Mesh(new THREE.TubeGeometry(w.path as unknown as THREE.Curve<THREE.Vector3>, len * 3, 0.27, 10), paintIt), new THREE.Mesh(new THREE.TubeGeometry(w.path as unknown as THREE.Curve<THREE.Vector3>, len * 3, 0.37, 10), ink));
    const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.14, w.y, 8), dark, Math.floor(len / 4)); for (let j = 0; j < posts.count; j++) { const p = w.path.getPointAt((j + 0.5) / posts.count); posts.setMatrixAt(j, m.makeTranslation(p.x, w.y / 2, p.z)); } posts.frustumCulled = false; k.scene.add(posts);
    for (const s of w.stops) { const p = w.path.getPointAt(s), a = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.3, 36), dark), b = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.34, 36), white); a.position.set(p.x, w.y + 0.22, p.z); b.position.copy(a.position); k.scene.add(a, b); }
    return (i === 0 ? [0, 0.5] : [0.12, 0.62]).map((from, j) => {
      const g = new THREE.Group(), shell = new THREE.MeshLambertMaterial({ color: '#fffaf2' }), glass = new THREE.MeshLambertMaterial({ color: '#4a2741' }), belt = new THREE.MeshLambertMaterial({ color: w.c }), cars = [0, 1, 2].map((n) => { const car = new THREE.Group(), body = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1.5, 6, 14).rotateX(Math.PI / 2).scale(1, 1.05, 1), shell), win = new THREE.Mesh(new THREE.BoxGeometry(0.83, 0.26, 1.5), glass), strip = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.13, 1.9), belt), box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.5), new THREE.MeshLambertMaterial({ color: '#d99b55' })), tape = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.41, 0.51), new THREE.MeshLambertMaterial({ color: '#ffa91f' })); win.position.y = 0.1; strip.position.y = -0.16; box.position.y = tape.position.y = 0.64; car.add(body, win, strip); if (n !== 1 || j === 0) car.add(box, tape); g.add(car); return car; }); k.scene.add(g); return { w, from, cars, lead: i === 0 && j === 0, len };
    });
  });
  const hemi = new THREE.HemisphereLight('#ffffff', '#c0a0b8', 2.2), key = new THREE.DirectionalLight('#fff2dc', 1.9); key.position.set(-5, 8, 4); k.scene.add(hemi, key);
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3(); let tall = false;
  return {
    shape: (r) => { tall = r < 0.9; },
    theme: (on) => { night.value = on ? 1 : 0; fog.value.set(on ? '#2a1526' : '#bfe4f2'); k.scene.background = fog.value; hemi.intensity = on ? 1.1 : 2.2; key.intensity = on ? 1.1 : 1.9; },
    frame: (_, time, p) => {
      (ground.material as THREE.ShaderMaterial).uniforms.time!.value = time; const lead = 0.1 + span(p, 0, 1) * 0.8;
      for (const x of trains) x.cars.forEach((car, n) => { const u = x.lead ? lead : (x.from + time * 0.018) % 1, s = Math.min(0.9995, Math.max(0.0005, u - (n * 2.36) / x.len)); x.w.path.getPointAt(s, a); x.w.path.getTangentAt(s, t); car.position.set(a.x, x.w.y + 0.72, a.z); car.rotation.y = Math.atan2(t.x, t.z); });
      // High over the map, down behind the train, and up again at the other end of town.
      const path = lines[0]!.path, low = ease(span(p, 0.06, 0.26)) * (1 - ease(span(p, 0.74, 0.95))), back = tall ? 0.105 : 0.085; path.getPointAt(Math.max(0, lead - back), a); path.getPointAt(Math.min(1, lead + 0.05), b);
      eye.set(mix(-13, 15, p) + k.pointer.x * 1.6, tall ? 40 : 28, mix(33, 22, p) + (tall ? 10 : 0)); look.set(mix(-7, 6, p), 0, mix(3, -4, p)); a.y += 4.3 + k.pointer.y * 0.7; a.x += k.pointer.x * 0.9; b.y += 0.6; eye.lerp(a, low); look.lerp(b, low); k.camera.fov = mix(36, 52, low); k.camera.updateProjectionMatrix(); k.camera.position.copy(eye); k.camera.lookAt(look);
    },
  };
};
export default build;
