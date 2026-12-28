'use client';
import { useSyncExternalStore } from 'react';

/** `data-motion` on <html> is set before first paint: from the visitor's own choice, else from their system. */
export const calm = (): boolean => document.documentElement.dataset.motion !== 'on';
const EVENT = 'belmarra:motion';
export const onMotionChange = (f: () => void) => { window.addEventListener(EVENT, f); return () => window.removeEventListener(EVENT, f); };
export function setMotion(on: boolean): void {
  document.documentElement.dataset.motion = on ? 'on' : 'off';
  try { localStorage.setItem('motion', on ? 'on' : 'off'); } catch { /* private mode */ }
  window.dispatchEvent(new Event(EVENT));
}
const GESTURES = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'scroll', 'keydown'] as const;
/** Runs once the visitor does anything at all, or at once when the page opens already scrolled. Scenes driven by scrolling need no script before that. */
export function onFirstMove(f: () => void): () => void {
  const end = () => { for (const e of GESTURES) window.removeEventListener(e, go); }, go = () => { end(); f(); };
  if (scrollY > 0) { f(); return () => undefined; }
  for (const e of GESTURES) window.addEventListener(e, go, { passive: true });
  return end;
}
export const useCalm = (): boolean => useSyncExternalStore(onMotionChange, calm, () => true);
/** Weak devices and data-savers get the rendered still instead of live 3D. */
export function canDraw3D(): boolean {
  const n = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (n.connection?.saveData || (n.deviceMemory ?? 8) < 3 || (n.hardwareConcurrency ?? 8) < 4) return false;
  try { const c = document.createElement('canvas'), gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true }); gl?.getExtension('WEBGL_lose_context')?.loseContext(); return !!gl; } catch { return false; }
}
/** Resolves when the page has stood still for a moment, or after three seconds at most. Heavy work that starts then is not felt in the hand. */
export const still = (): Promise<void> => new Promise((done) => {
  let quiet = setTimeout(end, 180); const most = setTimeout(end, 3000);
  function end() { clearTimeout(quiet); clearTimeout(most); window.removeEventListener('scroll', moved); done(); }
  function moved() { clearTimeout(quiet); quiet = setTimeout(end, 180); }
  window.addEventListener('scroll', moved, { passive: true });
});
