// Materials and the camera: every picture shares one light, one lens and one palette.
import * as THREE from 'three';

export const C = { aubergine: '#6a1b52', mango: '#ffa91f', sky: '#1fa9d6', pistachio: '#a3cb4b', ink: '#2b0f25', tile: '#e6ede9', cream: '#f4ead8', card: '#c8965a', white: '#f7f6f2', brick: '#b9583a', steel: '#b9c2c4', rose: '#d98a8f', teal: '#2f7f7a', navy: '#2d3f63', sand: '#dcc39a', olive: '#6f7a45', plum: '#8d4a78', charcoal: '#3a3440' };

const noise = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.55+n3(p*2.1)*.28+n3(p*4.3)*.17;}`;
/**
 * kind: clay (thumb-pressed), cloth (woven), paper (fibres), glaze (wet, wavy), enamel, metal, plain.
 * Surface detail is worked out in the shader from the object's own coordinates, so nothing needs unwrapping.
 */
export function mat(color, kind = 'clay', extra = {}) {
  const base = { clay: { roughness: 0.62, clearcoat: 0.08, clearcoatRoughness: 0.5 }, cloth: { roughness: 0.95, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff'), 0.4) }, paper: { roughness: 0.9 }, glaze: { roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06 }, enamel: { roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.1 }, metal: { roughness: 0.32, metalness: 0.9 }, rubber: { roughness: 0.75 }, plain: { roughness: 0.6 } }[kind];
  const m = new THREE.MeshPhysicalMaterial({ color, ...base, ...extra });
  const [scale, depth, tint] = { clay: [26, 0.0016, 0.07], cloth: [90, 0.0011, 0.1], paper: [60, 0.0006, 0.08], glaze: [9, 0.0035, 0.06], enamel: [7, 0.001, 0.03], metal: [40, 0.0002, 0.03], rubber: [70, 0.0006, 0.05], plain: [20, 0.0002, 0.03] }[kind];
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 wp0=vec4(position,1.);\n#ifdef USE_INSTANCING\nwp0=instanceMatrix*wp0;\n#endif\nvObj=(modelMatrix*wp0).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj;${noise}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat mott=fb(vObj*${(scale * 0.22).toFixed(2)});diffuseColor.rgb*=1.+(mott-.5)*${(tint * 2).toFixed(3)};`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{float hh=fb(vObj*${scale.toFixed(1)})*${depth.toFixed(5)}*${kind === 'cloth' ? '1.0' : '1.6'};
${kind === 'cloth' ? 'hh+=(sin(vObj.x*900.)*sin(vObj.y*900.)+sin(vObj.z*900.)*sin(vObj.y*900.))*.00018;' : ''}
vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);float hx=dFdx(hh),hy=dFdy(hh);vec3 r1=cross(dpy,normal),r2=cross(normal,dpx);float dt=dot(dpx,r1);vec3 g=sign(dt)*(hx*r1+hy*r2);normal=normalize(abs(dt)*normal-g);}`);
  };
  m.customProgramCacheKey = () => kind;
  return m;
}

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
export const times = {
  morning: { sun: '#ffe3bf', power: 4.7, dir: [-0.66, 0.52, 0.55], sky: '#b3c8ea', low: '#e6cfd8', skyPower: 0.36, env: 0.42, exposure: 1.0 },
  noon: { sun: '#fff3df', power: 4.8, dir: [-0.3, 0.9, 0.42], sky: '#b0cdee', low: '#e8d8dc', skyPower: 0.38, env: 0.34, exposure: 0.98 },
  evening: { sun: '#ff9f5e', power: 4.2, dir: [0.8, 0.32, 0.45], sky: '#8f7fb8', low: '#f0a97d', skyPower: 0.3, env: 0.3, exposure: 1.1 },
  night: { sun: '#ffcf8a', power: 2.0, dir: [0.45, 0.75, 0.3], sky: '#4d3a7a', low: '#5b2a55', skyPower: 0.2, env: 0.2, exposure: 1.15 },
};
/** Averages many simple pictures: each one moves the sun, the sky and the lens a little. The result is soft shadow, sky light and real blur. */
export async function develop({ renderer, scene, camera, focus, time = 'morning', lens = 0.02, passes = 120, width, height, radius = 6, center = [0, 1, 0], softness = 0.045, cutout = false, flat: plain = false }) {
  const T = typeof time === 'string' ? times[time] : time, gl = renderer;
  gl.setPixelRatio(1); gl.setSize(width, height, false); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.NoToneMapping;
  const half = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 0 }), sum = new THREE.WebGLRenderTarget(width, height, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.Scene().add(quad), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
  const add = new THREE.ShaderMaterial({ uniforms: { t: { value: half.texture } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;void main(){vec4 c=texture2D(t,u);gl_FragColor=vec4(min(c.rgb,vec3(24.)),c.a);}', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false });
  const lamp = (size) => { const l = new THREE.DirectionalLight('#fff', 1); l.castShadow = true; l.shadow.mapSize.set(size, size); Object.assign(l.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: 0.1, far: radius * 6 }); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.012; scene.add(l, l.target); l.target.position.set(...center); return l; };
  const sun = lamp(2048), dome = lamp(1024), fill = new THREE.HemisphereLight(T.sky, T.low, 0.22); scene.add(fill);
  // Reflections: a bright window, a warm floor, a cool ceiling.
  const room = new THREE.Scene(); room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(T.sky) }, b: { value: new THREE.Color(T.low) } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b;void main(){vec3 c=mix(b*.7,a*1.15,smoothstep(-.3,.6,p.y));gl_FragColor=vec4(c,1.);}' })));
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(9, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(T.sun).multiplyScalar(7), side: THREE.DoubleSide })); pane.position.set(T.dir[0] * 14, 5, T.dir[2] * 14 + 3); pane.lookAt(0, 1, 0); room.add(pane);
  const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(room, 0.02).texture; scene.environmentIntensity = T.env;
  const d0 = new THREE.Vector3(...T.dir).normalize(), u = new THREE.Vector3(0, 1, 0).cross(d0).normalize(), v = d0.clone().cross(u), c0 = new THREE.Vector3(...center), skyA = new THREE.Color(T.low), skyB = new THREE.Color(T.sky);
  const from = camera.position.clone(), look = new THREE.Vector3(...focus), right = new THREE.Vector3(), up = new THREE.Vector3(); camera.updateMatrixWorld(); const q0 = camera.quaternion.clone();
  const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(q0), dist = look.clone().sub(from).dot(forward), aim = from.clone().addScaledVector(forward, dist);
  right.set(1, 0, 0).applyQuaternion(q0); up.set(0, 1, 0).applyQuaternion(q0);
  gl.setRenderTarget(sum); gl.setClearColor(0, 0); gl.clear();
  const base = camera.projectionMatrix.clone();
  for (let i = 1; i <= passes; i++) {
    const a = halton(i, 2) * Math.PI * 2, r = Math.sqrt(halton(i, 3));
    sun.position.copy(c0).addScaledVector(d0.clone().addScaledVector(u, Math.cos(a) * r * softness).addScaledVector(v, Math.sin(a) * r * softness), radius * 2.6);
    sun.color.set(T.sun); sun.intensity = T.power;
    const y = 0.06 + 0.94 * halton(i, 5), p = halton(i, 7) * Math.PI * 2, s = Math.sqrt(1 - y * y);
    dome.position.copy(c0).add(new THREE.Vector3(Math.cos(p) * s, y, Math.sin(p) * s).multiplyScalar(radius * 2.6)); dome.color.copy(skyA).lerp(skyB, Math.min(1, y * 1.6)); dome.intensity = T.skyPower * 2 * Math.PI;
    // A thin lens: slide the camera sideways and shear the view so the plane in focus stays still.
    const la = halton(i, 11) * Math.PI * 2, lr = Math.sqrt(halton(i, 13)) * lens, lx = Math.cos(la) * lr, ly = Math.sin(la) * lr, jx = halton(i, 17) - 0.5, jy = halton(i, 19) - 0.5;
    camera.position.copy(from).addScaledVector(right, lx).addScaledVector(up, ly); camera.updateMatrixWorld();
    const m = camera.projectionMatrix.copy(base).elements; m[8] -= (lx / dist) * base.elements[0] - (jx * 2) / width; m[9] -= (ly / dist) * base.elements[5] - (jy * 2) / height; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    gl.setRenderTarget(half); gl.setClearColor(cutout ? '#000' : scene.userData.back ?? '#d9e4e2', cutout ? 0 : 1); gl.clear(); gl.render(scene, camera);
    quad.material = add; gl.autoClear = false; gl.setRenderTarget(sum); gl.render(flat, eye); gl.autoClear = true;
    if (i % 8 === 0) { gl.getContext().finish(); await new Promise((f) => setTimeout(f, 0)); }
  }
  void aim;
  quad.material = new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: sum.texture }, k: { value: T.exposure / passes }, n: { value: passes }, raw: { value: plain ? 1 : 0 }, s: { value: new THREE.Vector2(width, height) } }, vertexShader: add.vertexShader, fragmentShader: `varying vec2 u;uniform sampler2D t;uniform float k,n,raw;uniform vec2 s;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec4 m=texture2D(t,u);float al=clamp(m.a/n,0.,1.);if(al<.004){gl_FragColor=vec4(0.);return;}vec3 c=m.rgb*k/al;vec2 q=u-.5;c*=1.-dot(q,q)*${cutout ? '0.' : '.38'};
      if(raw>.5){c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,1.);return;}
      // Shadows lean aubergine, highlights stay warm; a gentle shoulder keeps the glaze from burning out.
      float l=dot(c,vec3(.2126,.7152,.0722));c=mix(c,c*vec3(1.16,.86,1.16)+vec3(.012,.0,.013),1.-smoothstep(0.02,.42,l));
      c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.12);
      c=max(c,0.);vec3 w=c*(1.+c/16.)/(1.+c*.62);c=w*1.12;
      c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
      c=mix(c,c*c*(3.-2.*c),.32);
      c+=(h(gl_FragCoord.xy)+h(gl_FragCoord.xy+7.)-1.)*.014;gl_FragColor=vec4(clamp(c,0.,1.)*al,al);}` });
  gl.setRenderTarget(null); gl.render(flat, eye);
  camera.position.copy(from); half.dispose(); sum.dispose(); pm.dispose();
}
