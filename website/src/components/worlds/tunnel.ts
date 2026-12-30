import * as THREE from 'three';
import { clamp, face, mix, paint, type Build } from './kit';

const R = 3.4, EVERY = 46;
/** The view from the driver's seat. Stations keep going by until somebody pulls the brake. */
const build: Build = async (k) => {
  await document.fonts.ready; const F = face(), words = k.data.words ?? ['', ''], ar = !!k.data.rtl, u = { go: { value: 0 }, warm: { value: 0 } };
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 150, 40, 1, true).rotateX(Math.PI / 2).translate(0, 0, -70), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, vertexShader: 'varying vec3 w;varying float d;void main(){w=position;vec4 e=modelViewMatrix*vec4(position,1.);d=-e.z;gl_Position=projectionMatrix*e;}', fragmentShader: `uniform float go,warm;varying vec3 w;varying float d;
void main(){float z=w.z-go,a=atan(w.y,w.x)*3.4;vec2 g=vec2(a,z)/vec2(.7,.42);g.x+=.5*mod(floor(g.y),2.);vec2 f=abs(fract(g)-.5);float line=step(.44,max(f.x,f.y)),rib=step(.5,abs(fract(z/9.2)*9.2-4.6)-3.9);
float s=mod(-z+4.,${EVERY}.)/${EVERY}.,hall=smoothstep(.0,.03,s)*smoothstep(.4,.36,s);vec3 dark=mix(vec3(.1,.035,.085),vec3(.055,.017,.045),line);dark=mix(dark,vec3(.02,.005,.017),rib);
vec3 tile=mix(vec3(.82,.86,.84),vec3(.55,.62,.6),line);if(w.y>-.6&&w.y<-.1)tile=vec3(1.,.4,.014);if(w.y<=-.6&&w.y>-.75)tile=vec3(.15,.01,.085);vec3 c=mix(dark,tile,hall);
float lamp=fract(z/4.6),up=smoothstep(.2,1.,w.y/3.4);if(w.y>3.05&&abs(w.x)<.7&&lamp>.3&&lamp<.7)c=vec3(1.,.86,.55);else c*=mix(.55+.9*up*exp(-pow((lamp-.5)*3.2,2.)),1.,hall);
c=mix(c,vec3(.012,.003,.01),smoothstep(18.,95.,d)*(1.-hall*.4));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); k.scene.add(tube);
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 150).rotateX(-Math.PI / 2).translate(0, -2.1, -70), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 w;varying float d;void main(){w=position;vec4 e=modelViewMatrix*vec4(position,1.);d=-e.z;gl_Position=projectionMatrix*e;}', fragmentShader: `uniform float go;varying vec3 w;varying float d;void main(){float z=w.z-go,x=abs(w.x);vec3 c=vec3(.045,.02,.04);if(fract(z/.95)<.4&&x<1.35)c=vec3(.13,.07,.085);if(abs(x-.92)<.07)c=vec3(.85,.8,.82);c=mix(c,vec3(.012,.003,.01),smoothstep(14.,80.,d));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); k.scene.add(bed);
  const sign = (text: string, back: string, ink: string) => paint(1024, 256, (c) => { c.fillStyle = back; c.fillRect(0, 0, 1024, 256); c.strokeStyle = ink; c.lineWidth = 18; c.strokeRect(9, 9, 1006, 238); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = ar ? 'rtl' : 'ltr'; let s = 150; do { c.font = `800 ${s}px ${F}`; s -= 6; } while (c.measureText(text).width > 900); c.fillText(text, 512, 138); });
  const missed = new THREE.MeshBasicMaterial({ map: sign(words[0]!, '#6a1b52', '#ffffff') }), found = new THREE.MeshBasicMaterial({ map: sign(words[1]!, '#ffa91f', '#2b0f25') });
  const halls = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.15), missed); b.position.set(s * 2.72, 0.95, 0); b.rotation.y = -s * 1.18; g.add(b); } k.scene.add(g); return g; });
  k.scene.background = new THREE.Color('#1c0a18'); let speed = 21, went = 0, stopAt = 0, told = false, tall = false;
  return {
    shape: (a) => { tall = a < 0.9; },
    frame: (dt, time) => {
      if (k.data.brake && !stopAt) { stopAt = (Math.floor(went / EVERY) + 2) * EVERY - 1; for (const h of halls) h.children.forEach((b) => { (b as THREE.Mesh).material = found; }); }
      if (stopAt) { const left = stopAt - went; speed = Math.min(speed, Math.max(0, Math.sqrt(Math.max(0, left)) * 3.1)); if (left < 0.06 && !told) { told = true; speed = 0; k.data.onStop?.(); } } else speed = mix(speed, 21, dt);
      went += speed * dt; u.go.value = went; const shake = clamp(speed / 21);
      halls.forEach((h, i) => { const first = Math.floor(went / EVERY), z = went - (first + i) * EVERY - 9; h.position.z = z > 6 ? z - halls.length * EVERY : z; });
      k.camera.fov = tall ? 78 : 62; k.camera.updateProjectionMatrix(); k.camera.position.set(Math.sin(time * 13) * 0.012 * shake + k.pointer.x * 0.22, 0.1 + Math.abs(Math.sin(time * 9)) * 0.022 * shake, 3.4); k.camera.lookAt(k.pointer.x * 1.2, 0.12 + k.pointer.y * 0.5, -14); k.camera.rotation.z += Math.sin(time * 1.7) * 0.01 * shake;
    },
  };
};
export default build;
