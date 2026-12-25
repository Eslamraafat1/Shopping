'use client';
import { useSyncExternalStore } from 'react';

let on = false; let stop: (() => void) | null = null; const heard = new Set<() => void>();
export const useSound = (): boolean => useSyncExternalStore((f) => { heard.add(f); return () => heard.delete(f); }, () => on, () => false);
/** Off on every visit until the visitor asks for it. The sound itself is made in the browser, so nothing is downloaded. */
export function setSound(next: boolean): void {
  if (next === on) return;
  on = next; heard.forEach((f) => f());
  if (!on) { stop?.(); stop = null; return; }
  void import('./sound').then((m) => { if (on) stop = m.station(); });
}
