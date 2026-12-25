import { CITY, districts, MAX_PEOPLE, thread } from '@/engines/weave';
import { whileSeen } from '../stage';
import { threadColours } from './look';

const STEPS = 22;
const vertex = `#version 300 es
in vec2 corner;in vec4 ends;in vec2 bend;in vec4 more;uniform vec4 fit;uniform vec2 px;uniform float grown,wide,flip;out float along,side,id,far;flat out vec3 tone;out vec2 cell;
vec2 path(float t){vec2 a=ends.xy,b=ends.zw,c=bend;float l1=distance(a,c),l2=distance(c,b),L=max(l1+l2,.001),s=t*L,r=min(.45,min(l1,l2)*.5);if(s<l1-r)return mix(a,c,l1>0.?s/l1:0.);if(s>l1+r)return mix(c,b,l2>0.?(s-l1)/l2:1.);float u=(s-l1+r)/max(2.*r,.001);vec2 p=mix(c,a,l1>0.?r/l1:0.),q=mix(c,b,l2>0.?r/l2:0.);return mix(mix(p,c,u),mix(c,q,u),u);}
void main(){float g=clamp((grown-more.x)/(6.+grown*.06),0.,1.);float t=corner.x*g;vec2 p=path(t),q=path(min(1.,t+.01)),o=path(max(0.,t-.01));vec2 d=normalize(q-o+1e-5);vec2 off=more.yy;p+=vec2(off.x,more.z);vec2 w=flip>.5?p.yx:p;vec2 dd=flip>.5?d.yx:d;vec2 s=(w*fit.xy+fit.zw);vec2 n=normalize(vec2(-dd.y,dd.x));s+=n*corner.y*wide*(g>0.?1.:0.);
float L=distance(ends.xy,bend)+distance(bend,ends.zw);along=t*L;far=g;side=corner.y;id=more.x;cell=p;int k=int(more.w);tone=k==0?vec3(1.,.663,.122):k==1?vec3(.122,.663,.839):k==2?vec3(.639,.796,.294):vec3(.878,.478,.722);gl_Position=vec4(s/px*2.-1.,0.,1.);gl_Position.y*=-1.;}`;
const fragment = `#version 300 es
precision highp float;in float along,side,id,far;flat in vec3 tone;in vec2 cell;uniform float time,cloth;out vec4 o;
void main(){if(far<=0.)discard;float over=sin(along*21.+id*3.1416);float round_=sqrt(max(0.,1.-side*side*.92));float twist=.5+.5*sin(along*95.+side*3.);vec3 c=tone*mix(.55,1.08,round_)*mix(1.,.86+.2*twist,.8);c*=mix(1.,.72+.34*over,cloth);
float run=fract(along*.11-time*.05+fract(id*.6180339));float carry=step(.9,fract(id*.754877));c=mix(c,vec3(1.,.97,.9),carry*smoothstep(.965,.985,run)*(1.-cloth*.35));gl_FragDepth=clamp(.5-.4*over*mix(.3,1.,cloth)+.0000051*mod(id*7919.,9973.),0.,1.);o=vec4(c,1.);}`;
export interface Cloth { set(people: number): void; stop(): void }
/** Ten thousand ribbons in one instanced draw. Depth alternates along each thread, so crossings really go over and under. */
export function openCloth(canvas: HTMLCanvasElement, still: boolean): Cloth | null {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false }); if (!gl) return null;
  const program = gl.createProgram(); for (const [k, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) { const s = gl.createShader(k)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(program, s); } gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null; gl.useProgram(program);
  const strip = new Float32Array((STEPS + 1) * 4); for (let i = 0; i <= STEPS; i++) strip.set([i / STEPS, -1, i / STEPS, 1], i * 4); const data = new Float32Array(MAX_PEOPLE * 10);
  for (let i = 0; i < MAX_PEOPLE; i++) { const h = thread(i), a = districts[h.from]!, b = districts[h.to]!, u = (Math.imul(i + 7, 2654435761) >>> 0) / 4294967296, v = (Math.imul(i + 91, 1597334677) >>> 0) / 4294967296; data.set([a.x, a.y, b.x, b.y, h.bend[0], h.bend[1], i, Math.round((u - 0.5) * 24) / 24, Math.round((v - 0.5) * 24) / 24, i % threadColours.length], i * 10); }
  const at = (n: string) => gl.getAttribLocation(program, n), uni = (n: string) => gl.getUniformLocation(program, n); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, strip, gl.STATIC_DRAW); gl.enableVertexAttribArray(at('corner')); gl.vertexAttribPointer(at('corner'), 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); for (const [n, size, from] of [['ends', 4, 0], ['bend', 2, 4], ['more', 4, 6]] as const) { gl.enableVertexAttribArray(at(n)); gl.vertexAttribPointer(at(n), size, gl.FLOAT, false, 40, from * 4); gl.vertexAttribDivisor(at(n), 1); }
  gl.enable(gl.DEPTH_TEST); gl.clearColor(0.133, 0.063, 0.118, 1); const u = { fit: uni('fit'), px: uni('px'), grown: uni('grown'), wide: uni('wide'), flip: uni('flip'), time: uni('time'), cloth: uni('cloth') }; let want = 0, now = 0, dpr = 1;
  const size = () => { dpr = Math.min(1.75, devicePixelRatio || 1); const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } };
  const draw = (time: number) => { const w = canvas.width, h = canvas.height, flip = w < h * 1.05, cw = (flip ? CITY.h : CITY.w) + 1.2, ch = (flip ? CITY.w : CITY.h) + 1.2; gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform4f(u.fit, w / cw, h / ch, (0.6 * w) / cw, (0.6 * h) / ch); gl.uniform2f(u.px, w, h); gl.uniform1f(u.flip, flip ? 1 : 0); gl.uniform1f(u.grown, now); const d = Math.min(1, Math.log10(Math.max(100, now) / 100) / 2); gl.uniform1f(u.wide, (2.6 - d * 0.75) * dpr); gl.uniform1f(u.cloth, d); gl.uniform1f(u.time, time); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (STEPS + 1) * 2, Math.max(0, Math.min(MAX_PEOPLE, Math.ceil(now)))); };
  const watch = new ResizeObserver(() => { size(); draw(0); }); watch.observe(canvas); size(); const stop = still ? () => undefined : whileSeen(canvas, (time, dt) => { if (Math.abs(want - now) > 0.5) now += (want - now) * Math.min(1, dt * 5); else now = want; draw(time); });
  return { set(n) { want = n; if (still) { now = n; draw(0); } }, stop() { stop(); watch.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
