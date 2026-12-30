import * as THREE from 'three';
import { clamp, face, paint, type Build } from './kit';

const INK = '#2b0f25', S = [2.7, 1.8, 1.9] as const;
/** Which way to hold the parcel to see: the front with its label, the seal on top, the photo on the side, the back. */
const holds: [number, number][] = [[-0.42, 0.2], [-0.3, 1.02], [-1.75, 0.16], [Math.PI - 0.35, 0.2]];
const bars = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => { let n = 5; for (let i = x; i < x + w; ) { n = (n * 13 + 7) % 11; const a = 3 + (n % 4) * 3; c.fillRect(i, y, a, h); i += a + 4 + (n % 3) * 3; } };
/** One parcel to pick up and turn round. The brand page writes on it; the safety page points at its sides. */
const build: Build = async (k) => {
  await document.fonts.ready; const F = face(), ar = !!k.data.rtl, group = new THREE.Group(), side = (w: number, h: number) => { const t = paint(w, h, () => undefined); return new THREE.MeshLambertMaterial({ map: t }); };
  const W = 1080, H = 720, D = 760, mats = { x: side(D, H), x2: side(D, H), y: side(W, D), y2: side(W, D), z: side(W, H), z2: side(W, H) };
  const cube = new THREE.Mesh(new THREE.BoxGeometry(...S), [mats.x, mats.x2, mats.y, mats.y2, mats.z, mats.z2]); group.add(cube);
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.09, 48), new THREE.MeshLambertMaterial({ color: '#8a2a6d' })), top = new THREE.Mesh(new THREE.CircleGeometry(0.4, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: paint(512, 512, (c) => { c.fillStyle = '#6a1b52'; c.fillRect(0, 0, 512, 512); c.strokeStyle = '#fff'; c.lineWidth = 12; c.setLineDash([22, 16]); c.beginPath(); c.arc(256, 256, 214, 0, 7); c.stroke(); c.setLineDash([]); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `800 74px ${F}`; c.fillText('BM', 256, 214); c.font = `800 92px ${F}`; c.fillText('100001', 256, 312); c.fillStyle = '#ffa91f'; c.beginPath(); c.arc(256, 382, 26, 0, 7); c.fill(); }) }));
  seal.position.y = S[1] / 2 + 0.045; top.position.y = S[1] / 2 + 0.095; group.add(seal, top);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: paint(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 10, 128, 128, 126); g.addColorStop(0, 'rgba(43,15,37,.38)'); g.addColorStop(1, 'rgba(43,15,37,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }) })); shade.position.y = -1.75;
  k.scene.add(group, shade, new THREE.HemisphereLight('#ffffff', '#e6c4d8', 2.9)); const sun = new THREE.DirectionalLight('#fff0d8', 1.7); sun.position.set(-3, 6, 6); k.scene.add(sun);
  const board = (c: CanvasRenderingContext2D, w: number, h: number) => { c.fillStyle = '#d99b55'; c.fillRect(0, 0, w, h); c.globalAlpha = 0.07; c.fillStyle = '#6b3d10'; for (let y = 0; y < h; y += 9) c.fillRect(0, y, w, 3); c.globalAlpha = 1; };
  const wrap = (c: CanvasRenderingContext2D, text: string, w: number, size: number): number => { let s = size; do { c.font = `800 ${s}px ${F}`; s -= 6; } while (c.measureText(text).width > w && s > 34); return s; };
  let told = '';
  const dress = () => {
    const name = (k.data.name ?? '').trim(), colour = k.data.colour ?? '#ffa91f', key = `${name}|${colour}`; if (key === told) return; told = key; const pale = ['#ffa91f', '#a4cf3f', '#f0a4d3', '#1fa9d6'].includes(colour) ? INK : '#fff', brand = !!name;
    const draw = (m: THREE.MeshLambertMaterial, f: (c: CanvasRenderingContext2D, w: number, h: number) => void) => { const e = m.map!.image as HTMLCanvasElement, c = e.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.direction = ar ? 'rtl' : 'ltr'; board(c, e.width, e.height); f(c, e.width, e.height); m.map!.needsUpdate = true; };
    const band = (c: CanvasRenderingContext2D, w: number, h: number) => { c.fillStyle = colour; c.fillRect(w / 2 - 70, 0, 140, h); };
    draw(mats.z, (c, w, h) => {
      if (brand) { c.fillStyle = colour; c.fillRect(0, h * 0.2, w, h * 0.6); c.fillStyle = pale; c.textAlign = 'center'; c.textBaseline = 'middle'; wrap(c, name, w * 0.86, 230); c.fillText(name, w / 2, h * 0.5 + 10); c.textBaseline = 'alphabetic'; return; }
      band(c, w, h); c.fillStyle = '#fffaf0'; c.fillRect(150, 130, 780, 470); c.strokeStyle = INK; c.lineWidth = 14; c.strokeRect(150, 130, 780, 470); c.fillStyle = INK; const x = ar ? 890 : 190; c.textAlign = ar ? 'right' : 'left'; c.font = `800 62px ${F}`; c.fillText(k.data.words?.[0] ?? '', x, 225); c.font = `600 46px ${F}`; c.fillText(k.data.words?.[1] ?? '', x, 300); c.fillText(k.data.words?.[2] ?? '', x, 365); bars(c, 200, 415, 640, 110); c.textAlign = 'center'; c.font = '700 40px monospace'; c.fillText('BM-100001', 540, 574);
    });
    draw(mats.z2, (c, w, h) => { band(c, w, h); c.fillStyle = INK; c.textAlign = 'center'; c.font = `800 80px ${F}`; c.strokeStyle = INK; c.lineWidth = 16; for (const x of [250, 420]) { c.beginPath(); c.moveTo(x, 500); c.lineTo(x, 250); c.moveTo(x - 60, 320); c.lineTo(x, 240); c.lineTo(x + 60, 320); c.stroke(); } c.fillRect(190, 530, 290, 16); wrap(c, k.data.words?.[4] ?? '', 380, 74); c.fillText(k.data.words?.[4] ?? '', 830, 400); });
    for (const m of [mats.x, mats.x2]) draw(m, (c, w, h) => { if (brand) { c.fillStyle = colour; c.fillRect(0, h * 0.2, w, h * 0.6); c.fillStyle = pale; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 300px ${F}`; c.fillText([...name][0] ?? '', w / 2, h / 2 + 16); c.textBaseline = 'alphabetic'; return; } c.save(); c.translate(w / 2, h / 2); c.rotate(-0.05); c.fillStyle = '#fff'; c.fillRect(-215, -270, 430, 520); c.fillStyle = '#cfe9f2'; c.fillRect(-185, -240, 370, 370); c.fillStyle = '#1fa9d6'; c.beginPath(); c.moveTo(-95, -130); c.lineTo(-40, -165); c.lineTo(40, -165); c.lineTo(95, -130); c.lineTo(140, -60); c.lineTo(92, -30); c.lineTo(80, -52); c.lineTo(80, 95); c.lineTo(-80, 95); c.lineTo(-80, -52); c.lineTo(-92, -30); c.lineTo(-140, -60); c.fill(); c.fillStyle = INK; c.textAlign = 'center'; wrap(c, k.data.words?.[3] ?? '', 380, 60); c.fillText(k.data.words?.[3] ?? '', 0, 210); c.restore(); });
    for (const m of [mats.y, mats.y2]) draw(m, (c, w, h) => { band(c, w, h); c.strokeStyle = 'rgba(90,50,15,.55)'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); });
  };
  dress();
  const now = { yaw: -0.42, pitch: 0.2, vy: 0, vp: 0 }, grab = { on: false, x: 0, y: 0, id: -1 }; let wanted = k.data.face, rest = 0, near = 7.4;
  const down = (e: PointerEvent) => { grab.on = true; grab.x = e.clientX; grab.y = e.clientY; grab.id = e.pointerId; k.canvas.setPointerCapture(e.pointerId); k.canvas.style.cursor = 'grabbing'; k.data.onTurn?.(); }, move = (e: PointerEvent) => { if (!grab.on || e.pointerId !== grab.id) return; now.vy = (e.clientX - grab.x) * 0.011; now.vp = (e.clientY - grab.y) * 0.008; now.yaw += now.vy; now.pitch = clamp(now.pitch + now.vp, -0.5, 1.25); grab.x = e.clientX; grab.y = e.clientY; rest = 4; wanted = undefined; }, up = () => { grab.on = false; k.canvas.style.cursor = 'grab'; };
  k.canvas.style.cursor = 'grab'; k.canvas.style.touchAction = 'pan-y'; k.canvas.addEventListener('pointerdown', down); k.canvas.addEventListener('pointermove', move); k.canvas.addEventListener('pointerup', up); k.canvas.addEventListener('pointercancel', up);
  let last = k.data.face;
  return {
    shape: (a) => { near = a < 1 ? 6.2 / Math.max(0.62, a) : 7.2; },
    frame: (dt, time) => {
      dress(); if (k.data.face !== last) { last = k.data.face; wanted = last; rest = 6; }
      if (!grab.on) {
        const goal = wanted === undefined ? undefined : holds[wanted];
        if (goal) { const turn = Math.atan2(Math.sin(goal[0] - now.yaw), Math.cos(goal[0] - now.yaw)), f = 1 - Math.exp(-dt * 6.5); now.yaw += turn * f; now.pitch += (goal[1] - now.pitch) * f; now.vy = 0; } else { now.yaw += now.vy * 60 * dt; now.vy *= Math.exp(-dt * 2.6); rest -= dt; if (rest < 0) { now.yaw += dt * 0.32; now.pitch += (0.24 - now.pitch) * dt; } }
      }
      group.rotation.set(now.pitch, now.yaw, 0, 'XYZ'); group.position.y = Math.sin(time * 1.3) * 0.07; shade.scale.setScalar(1 - group.position.y * 0.6); k.camera.position.set(0, 0.6, near); k.camera.lookAt(0, -0.1, 0);
    },
  };
};
export default build;
