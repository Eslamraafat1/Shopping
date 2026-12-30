import * as THREE from 'three';
import { clamp, ease, mix, span, type Build } from './kit';

const COLS = 125, ROWS = 80, GAP = 0.86;
/** The same sum the shader does, so the label can follow the box it belongs to. */
const swell = (x: number, z: number, t: number): number => Math.sin(x * 0.22 + t * 0.9) * 0.55 + Math.sin(z * 0.31 - t * 0.7 + x * 0.08) * 0.5 + Math.sin((x + z) * 0.11 + t * 0.45) * 0.7;
/** Ten thousand boxes, counted: 125 across and 80 deep. They swell like water, rise under the pointer, and one of them always says who holds it. */
const build: Build = (k) => {
  const n = COLS * ROWS, box = new THREE.BoxGeometry(0.66, 0.5, 0.6), boxes = new THREE.InstancedMesh(box, undefined, n), info = new Float32Array(n * 3);
  const u = { time: { value: 0 }, hand: { value: new THREE.Vector3(0, 0, 99) }, one: { value: new THREE.Vector2(0, 0) }, lift: { value: 0 }, fog: { value: new THREE.Color('#2b0f25') } };
  for (let i = 0; i < n; i++) { info[i * 3] = ((i % COLS) - (COLS - 1) / 2) * GAP; info[i * 3 + 1] = (Math.floor(i / COLS) - ROWS + 12) * GAP; info[i * 3 + 2] = ((i * 7919) % 101) / 101; }
  box.setAttribute('spot', new THREE.InstancedBufferAttribute(info, 3));
  boxes.material = new THREE.ShaderMaterial({ uniforms: u, vertexShader: `uniform float time,lift;uniform vec3 hand;uniform vec2 one;attribute vec3 spot;varying vec3 n,q;varying float d,r,me,up;
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
void main(){q=position;r=spot.z;vec2 g=spot.xy;float w=sin(g.x*.22+time*.9)*.55+sin(g.y*.31-time*.7+g.x*.08)*.5+sin((g.x+g.y)*.11+time*.45)*.7;float near=exp(-dot(g-hand.xz,g-hand.xz)*.09);me=step(length(g-one),.2);up=near;
vec3 p=position;n=normal;p.xz=rot((r-.5)*.7)*p.xz;n.xz=rot((r-.5)*.7)*n.xz;float a=cos(g.x*.22+time*.9)*.13;p.xy=rot(-a)*p.xy;n.xy=rot(-a)*n.xy;p*=1.+me*lift*.9;
vec4 e=viewMatrix*vec4(p+vec3(g.x,w+near*1.5+me*lift*2.6,g.y),1.);d=-e.z;gl_Position=projectionMatrix*e;}`,
    fragmentShader: `uniform vec3 fog;varying vec3 n,q;varying float d,r,me,up;
void main(){vec3 N=normalize(n);float l=smoothstep(-.35,.9,dot(N,normalize(vec3(-.4,.85,.45))));vec3 c=mix(vec3(.62,.36,.12),vec3(.84,.55,.24),r);if(r>.93)c=vec3(.013,.4,.68);else if(r>.86)c=vec3(.36,.62,.05);else if(r>.8)c=vec3(.87,.37,.65);
c=mix(c,vec3(1.,.4,.014),max(me,up*.75));vec3 tape=r>.8?vec3(1.):vec3(1.,.4,.014);if(abs(q.x)<.05)c=mix(tape,vec3(1.),me);if(length(q.xz)<.1&&q.y>.24)c=vec3(.145,.01,.085);
vec3 o=c*mix(vec3(.3,.17,.36),vec3(1.1,1.03,.95),l);o=mix(o,fog,smoothstep(26.,62.,d));gl_FragColor=vec4(o,1.);\n#include <colorspace_fragment>\n}` });
  boxes.frustumCulled = false; k.scene.add(boxes);
  const ray = new THREE.Raycaster(), v = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), aim = new THREE.Vector3(), at = new THREE.Vector3(), one = { q: 0, r: 0 }; let next = 0, wide = 0, tall = false, lift = 0;
  const words = k.data.words ?? [];
  return {
    shape: (a) => { tall = a < 0.9; },
    frame: (dt, time, p) => {
      u.time.value = time; const roll = tall ? 0.6 : 1, drift = Math.sin(time * 0.09) * 2.4;
      k.camera.position.set(drift + k.pointer.x * 1.2, mix(7.6, 11, p) * roll + 1.4, 15.5); k.camera.lookAt(drift * 0.4 + k.pointer.x * 2, 0, -7.5 + (tall ? 3 : 0));
      if (k.pointer.on) { ray.setFromCamera(v.set(k.pointer.x, k.pointer.y), k.camera); if (ray.ray.intersectPlane(ground, aim)) u.hand.value.lerp(aim, Math.min(1, dt * 9)); } else { aim.set(Math.sin(time * 0.5) * (tall ? 3 : 8), 0, Math.sin(time * 0.83) * 4 + 1); u.hand.value.lerp(aim, Math.min(1, dt * 2)); }
      const h = u.hand.value; if (time > next) { const q = clamp(Math.round(h.x / GAP + (COLS - 1) / 2), 0, COLS - 1), r = clamp(Math.round(h.z / GAP + ROWS - 12), 0, ROWS - 1); if (q !== one.q || r !== one.r) { one.q = q; one.r = r; lift = 0; next = time + 1.5; } }
      const x = (one.q - (COLS - 1) / 2) * GAP, z = (one.r - ROWS + 12) * GAP; u.one.value.set(x, z); lift = Math.min(1, lift + dt * 3.2); u.lift.value = ease(lift);
      const e = k.data.label; if (e) {
        const w = k.host.clientWidth, hgt = k.host.clientHeight; at.set(x, swell(x, z, time) + 1.5 * Math.exp(-((x - h.x) ** 2 + (z - h.z) ** 2) * 0.09) + ease(lift) * 2.6 + 0.9, z).project(k.camera); const left = (at.x * 0.5 + 0.5) * w, back = left > w * 0.55;
        e.style.transform = `translate(${clamp(left - (back ? wide : 0), 6, w - wide - 6).toFixed(1)}px, ${clamp((0.5 - at.y * 0.5) * hgt, 30, hgt - 30).toFixed(1)}px) translateY(-100%)`; e.style.opacity = String(span(lift, 0.3, 0.7));
        const text = `${words[0]} ${new Intl.NumberFormat(k.data.rtl ? 'ar-EG' : 'en', { useGrouping: false }).format(one.r * COLS + one.q + 1)}: ${words[1 + ((one.q * 5 + one.r * 3) % Math.max(1, words.length - 1))]}`; if (e.textContent !== text) { e.textContent = text; wide = e.offsetWidth; }
      }
    },
  };
};
export default build;
