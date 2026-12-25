// Pieces on a clear background, for scenes that move in the page.
import * as THREE from 'three';
import { C, mat } from './look.js';
import { cast, person, walk } from './people.js';
import * as P from './props.js';

const stand = (pose = {}) => ({ smile: 0.8, ...pose });
const both = (y = 0.98, z = 0.3, w = 0.13) => ({ hands: { l: [w, y, z], r: [-w, y, z] }, elbow: { l: [0.8, -0.7, -0.2], r: [-0.8, -0.7, -0.2] } });
const bare = (i, more = {}) => ({ ...cast[i], wear: { ...cast[i].wear, bag: undefined, ...more } });
const full = (scene, extra = {}) => ({ scene, cutout: true, camera: [0, 0.98, 7], look: [0, 0.88, 0], fov: 16, lens: 0, radius: 1.6, center: [0, 0.9, 0], ...extra });
/** Someone seen from the side, walking towards the right of the picture. */
const walker = (who, t, parcel) => () => { const s = new THREE.Scene(), g = person({ ...who, pose: { ...walk(t), smile: 0.8, ...(parcel ? both(0.96, 0.27) : {}) } }); if (parcel) P.parcel(g, { w: 0.24, h: 0.17, d: 0.2, p: [0, 0.92, 0.33] }); g.rotation.y = 1.3; s.add(g); return full(s); };
const strapped = (i, side = 'l') => () => { const s = new THREE.Scene(), x = side === 'l' ? 0.19 : -0.19, o = side === 'l' ? 'r' : 'l'; s.add(person({ ...cast[i], pose: { smile: 0.8, turn: side === 'l' ? -0.35 : 0.35, hands: { [side]: [x, 1.74, 0], [o]: [-x * 1.2, 0.74, 0.04] }, grip: { [side]: true }, elbow: { [side]: [Math.sign(x), -0.1, 0.4] } } })); return full(s, { look: [0, 0.94, 0], camera: [0, 1.02, 7], fov: 17 }); };
const seated = (i, parcel) => () => { const s = new THREE.Scene(); s.add(person({ ...bare(i), pose: { smile: 0.8, hip: 0.5, turn: 0.3, feet: { l: [0.1, 0.05, 0.42], r: [-0.1, 0.05, 0.42] }, hands: { l: [0.12, 0.62, 0.26], r: [-0.12, 0.62, 0.26] } } })); if (parcel) P.parcel(s, { w: 0.26, h: 0.18, d: 0.2, p: [0, 0.62, 0.34], ry: 0.2 }); return full(s, { look: [0, 0.72, 0], camera: [0.6, 1.2, 7], fov: 13.5 }); };

/** The backpack: `shell` closed, `inside` as a scanner sees it. Both use one camera, so the lens lines up. */
function bag(xray) {
  const s = new THREE.Scene(), add = (shape, color, kind = 'cloth', cell = 0.012) => P.clay(s, shape, xray ? ray(color) : mat(color, kind), cell);
  const body = P.blend(0.05, P.block([0, 0.52, 0], [0.78, 0.98, 0.36], 0.16));
  if (!xray) {
    add(P.bump(body, (x, y) => 0.004 * Math.sin(y * 24 + Math.sin(x * 9) * 1.5)), C.aubergine);
    add(P.bump(P.block([0, 0.32, 0.2], [0.6, 0.44, 0.13], 0.06), (x, y) => 0.003 * Math.sin(x * 30)), '#7c2560');
    P.clay(s, P.blend(0.004, P.limb([-0.24, 0.5, 0.262], [0.24, 0.5, 0.262], 0.012)), mat(C.mango, 'enamel'), 0.006); P.clay(s, P.limb([0.24, 0.5, 0.265], [0.25, 0.42, 0.28], 0.016), mat(C.mango, 'enamel'), 0.006);
    const zip = Array.from({ length: 19 }, (_, i) => { const a = (i / 18) * Math.PI; return [Math.cos(a) * 0.33, 0.66 + Math.sin(a) * 0.26, 0.165]; }); P.clay(s, P.blend(0.004, ...zip.slice(1).map((q, i) => P.limb(zip[i], q, 0.011))), mat(C.mango, 'enamel'), 0.007);
    P.clay(s, P.ring([0, 1.04, -0.02], 0.09, 0.024, 'z'), mat('#4d123b', 'cloth'), 0.008); for (const x of [-1, 1]) P.clay(s, P.blend(0.02, P.limb([x * 0.3, 0.9, -0.1], [x * 0.47, 0.72, -0.06], 0.035), P.limb([x * 0.47, 0.72, -0.06], [x * 0.45, 0.24, -0.1], 0.033), P.limb([x * 0.45, 0.24, -0.1], [x * 0.34, 0.12, -0.1], 0.03)), mat('#4d123b', 'cloth'), 0.01);
  } else {
    const shell = P.add(s, P.box(0.78, 0.98, 0.36, 0.16), ray('#9fd6e4', 0.35), [0, 0.52, 0]); shell.renderOrder = 0;
    // Laptop, lunch box with its lid and a fork, umbrella. The space at the top right stays empty.
    P.add(s, P.box(0.56, 0.38, 0.05, 0.02), ray('#1c86b8'), [0, 0.3, -0.08]); P.add(s, P.box(0.5, 0.3, 0.02, 0.01), ray('#1c86b8'), [0, 0.31, -0.05]); for (let i = 0; i < 4; i++) P.add(s, P.box(0.42, 0.025, 0.012, 0.005), ray('#0f5d86'), [0, 0.21 + i * 0.055, -0.03]);
    P.add(s, P.box(0.34, 0.17, 0.2, 0.04), ray('#f08a1a'), [-0.14, 0.18, 0.08]); P.add(s, P.box(0.36, 0.035, 0.21, 0.015), ray('#d06a00'), [-0.14, 0.275, 0.08]); for (const [x, r] of [[-0.22, 0.05], [-0.12, 0.042], [-0.05, 0.036]]) P.add(s, new THREE.SphereGeometry(r, 24, 16), ray('#d06a00'), [x, 0.17, 0.08]);
    const u = P.group(s, [-0.24, 0.62, 0.02]); u.rotation.z = 0.1; P.add(u, new THREE.CylinderGeometry(0.012, 0.012, 0.62, 16), ray('#3f7d1f'), [0, 0, 0]); P.add(u, new THREE.CylinderGeometry(0.065, 0.02, 0.4, 24), ray('#8fc234'), [0, -0.02, 0]); P.add(u, new THREE.TorusGeometry(0.045, 0.012, 14, 28, Math.PI), ray('#3f7d1f'), [0.045, 0.31, 0]);
    P.add(s, P.box(0.09, 0.17, 0.02, 0.01), ray('#1c86b8'), [0.27, 0.27, 0.1]); for (let i = 0; i < 3; i++) P.add(s, new THREE.TorusGeometry(0.028, 0.006, 10, 24), ray('#0f5d86'), [0.2 + i * 0.035, 0.42, 0.12]);
  }
  return full(s, { camera: [0, 0.56, 6], look: [0, 0.545, 0], fov: 11.2, center: [0, 0.5, 0], radius: 1.1 });
}
/** Scanner glass: dense at the edges, clear in the middle, darker where things overlap. */
function ray(color, k = 1) { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.FrontSide, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, uniforms: { c: { value: new THREE.Color(color) }, k: { value: k } }, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,v;uniform vec3 c;uniform float k;void main(){float e=1.-abs(dot(normalize(n),normalize(v)));float t=(.38+1.25*pow(e,1.6))*k;gl_FragColor=vec4(pow(max(c,vec3(.02)),vec3(t)),1.);}' }); }

const box = (only) => () => { const s = new THREE.Scene(); P.parcel(s, { w: 0.62, h: 0.4, d: 0.46, p: [0, 0, 0], ry: 0.45, tape: '#ffffff', ...(only ? {} : {}) }); if (only !== undefined) s.traverse((o) => { if (!o.isMesh) return; const white = o.material.color?.getHexString() === 'ffffff' && !o.userData.label; if (only === 'tape' ? !white : white) { o.material = o.material.clone(); Object.assign(o.material, { colorWrite: false, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 4000 }); o.renderOrder = -1; } }); return { scene: s, cutout: true, camera: [0, 1.25, 3.6], look: [0, 0.19, 0], fov: 16, lens: 0, radius: 1, center: [0, 0.2, 0] }; };

export const cutouts = {
  'cut-walk-a': walker(cast[0], 0.9, true), 'cut-walk-b': walker(cast[1], 2.3), 'cut-walk-c': walker(cast[2], 3.8), 'cut-walk-d': walker(cast[7], 0.7), 'cut-walk-e': walker(cast[10], 2.6, true), 'cut-walk-f': walker(cast[3], 4.1), 'cut-walk-g': walker(cast[4], 1.1), 'cut-walk-h': walker(cast[8], 0.8, true),
  'cut-strap-a': strapped(1), 'cut-strap-b': strapped(6, 'r'), 'cut-strap-c': strapped(7), 'cut-strap-d': strapped(2, 'r'), 'cut-strap-e': strapped(11),
  'cut-sit-a': seated(5), 'cut-sit-b': seated(0, true), 'cut-sit-c': seated(4),
  'cut-stand-a': () => { const s = new THREE.Scene(); s.add(person({ ...cast[3], pose: stand({ turn: 0.4 }) })); return full(s); },
  'cut-stand-b': () => { const s = new THREE.Scene(), g = person({ ...cast[11], pose: stand({ turn: -0.3, ...both() }) }); P.parcel(g, { w: 0.26, h: 0.18, d: 0.2, p: [0, 0.94, 0.33] }); s.add(g); return full(s); },
  'cut-bag': () => bag(false), 'cut-bag-xray': () => ({ ...bag(true), cutout: false, back: '#e9f3f3', flat: true }),
  'cut-parcel': box('box'), 'cut-tape': box('tape'),
  ...Object.fromEntries([['a', '#cf9668', C.mango], ['b', '#8a5638', C.sky], ['c', '#e3b18a', C.plum], ['d', '#6b4028', C.pistachio]].map(([k, skin, sleeve]) => [`cut-hand-${k}`, () => { const s = new THREE.Scene(); P.clay(s, P.blend(0.03, P.limb([0, 0.05, 0], [0, 0.52, 0], 0.062, 0.05), P.egg([0, 0.62, 0], [0.085, 0.1, 0.045]), ...[-0.058, -0.02, 0.018, 0.055].map((x, i) => P.limb([x, 0.67, 0], [x * 1.3, 0.79 - Math.abs(i - 1.5) * 0.02, 0.05], 0.02, 0.017)), P.limb([-0.07, 0.58, 0.01], [-0.115, 0.68, 0.06], 0.024, 0.019)), mat(skin, 'clay'), 0.007); P.clay(s, P.cut(0.01, P.blend(0.02, P.limb([0, -0.2, 0], [0, 0.34, 0], 0.115, 0.088)), P.half('y', 0.0, 1)), mat(sleeve, 'cloth'), 0.009); return { scene: s, cutout: true, camera: [0, 0.42, 5], look: [0, 0.4, 0], fov: 10, lens: 0, radius: 0.8, center: [0, 0.4, 0] }; }])),
  'cut-microbus': () => { const s = new THREE.Scene(); P.microbus(s, { p: [0, 0, 0], ry: Math.PI / 2, belt: C.mango }); return { scene: s, cutout: true, camera: [0, 1.1, 14], look: [0, 0.72, 0], fov: 6.6, lens: 0, radius: 3, center: [0, 0.7, 0] }; },
  'cut-van': () => { const s = new THREE.Scene(); P.microbus(s, { p: [0, 0, 0], ry: Math.PI / 2, color: '#ffffff', belt: C.ink, rack: false }); return { scene: s, cutout: true, camera: [0, 1.1, 14], look: [0, 0.72, 0], fov: 6.6, lens: 0, radius: 3, center: [0, 0.7, 0] }; },
  ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`zoe-${i}`, walker(cast[0], (i / 12) * Math.PI * 2, true)])),
};
