'use client';
import { useSyncExternalStore } from 'react';

/** What this visitor did on the way. The last stop draws its map from it. Kept in this tab only. */
export interface Visit { from?: { ar: string; en: string }; to?: { ar: string; en: string }; brand?: string; colour?: string; people?: number }
const KEY = 'visit', heard = new Set<() => void>(), none: Visit = {}; let now: Visit | undefined;
export const visit = (): Visit => { if (!now) try { now = JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Visit; } catch { now = {}; } return now; };
export function note(v: Visit): void { now = { ...visit(), ...v }; try { sessionStorage.setItem(KEY, JSON.stringify(now)); } catch { /* private mode */ } heard.forEach((f) => f()); }
export const useVisit = (): Visit => useSyncExternalStore((f) => { heard.add(f); return () => heard.delete(f); }, visit, () => none);
