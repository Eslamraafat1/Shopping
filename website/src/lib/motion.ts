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
export const useCalm = (): boolean => useSyncExternalStore(onMotionChange, calm, () => true);
/** Weak devices and data-savers get the rendered still instead of live 3D. */
export function canDraw3D(): boolean {
  const n = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (n.connection?.saveData || (n.deviceMemory ?? 8) < 3 || (n.hardwareConcurrency ?? 8) < 4) return false;
  try { const c = document.createElement('canvas'), gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true }); gl?.getExtension('WEBGL_lose_context')?.loseContext(); return !!gl; } catch { return false; }
}
