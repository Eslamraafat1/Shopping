import * as THREE from 'three';

export interface Figure { hold: boolean; skirt: boolean; geometry: THREE.BufferGeometry }
async function load(): Promise<Figure[]> {
  const raw = await (await fetch('/models/crowd.bin')).arrayBuffer(), n = new DataView(raw).getUint32(0, true), start = 4 + n;
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n))) as { hold: boolean; skirt: boolean; v: number; i: number; pos: number; nor: number; col: number; idx: number }[];
  return head.map((h) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(raw, start + h.pos, h.v * 3), 3, false)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(raw, start + h.nor, h.v * 3), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(raw, start + h.col, h.v * 3), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(raw, start + h.idx, h.i), 1)); return { hold: h.hold, skirt: h.skirt, geometry: g }; });
}
let once: Promise<Figure[]> | undefined;
/** The crowd's bodies, fetched once and shared by every scene that needs people. */
export const figures = (): Promise<Figure[]> => (once ??= load().catch((e: unknown) => { once = undefined; throw e; }));
