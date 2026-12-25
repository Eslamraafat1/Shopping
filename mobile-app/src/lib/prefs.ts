import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import type { Locale } from '@/config/brand';

export type Role = 'commuter' | 'company' | 'point' | 'recipient';
export type Prefs = {
  locale: Locale; theme: 'system' | 'light' | 'dark'; onboarded: boolean; role: Role;
  /** The company shown when someone belongs to more than one, and the shop counter for someone who runs several. */
  companyId: string | null; pointId: string | null;
  /** Codes tracked on this phone, newest first. */
  tracked: string[];
  /** The API does not list blocks, so the names needed to undo one are kept here. */
  blocked: { id: string; name: string }[];
};
const start: Prefs = { locale: 'ar', theme: 'system', onboarded: false, role: 'recipient', companyId: null, pointId: null, tracked: [], blocked: [] };
const KEY = 'belmarra.prefs';
let now: Prefs = start;
const listeners = new Set<() => void>();

export async function loadPrefs(): Promise<Prefs> {
  try { now = { ...start, ...(JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') as Partial<Prefs>) }; } catch { now = start; }
  for (const f of listeners) f();
  return now;
}
export const prefs = (): Prefs => now;
export async function setPrefs(p: Partial<Prefs>): Promise<void> {
  now = { ...now, ...p };
  for (const f of listeners) f();
  await AsyncStorage.setItem(KEY, JSON.stringify(now));
}
const subscribe = (f: () => void): (() => void) => { listeners.add(f); return () => listeners.delete(f); };
export const usePrefs = (): Prefs => useSyncExternalStore(subscribe, prefs, prefs);
export const rememberCode = (code: string): Promise<void> => setPrefs({ tracked: [code, ...now.tracked.filter((c) => c !== code)].slice(0, 8) });
