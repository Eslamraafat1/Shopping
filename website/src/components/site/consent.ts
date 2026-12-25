'use client';
import { useSyncExternalStore } from 'react';

/** Nothing optional runs before this says so. The site has no analytics or adverts today; the choice is kept for the day the owner adds one. */
export interface Consent { measure: boolean }
const KEY = 'consent'; const heard = new Set<() => void>(); let open = false; let read: Consent | null | undefined;
const tell = () => heard.forEach((f) => f());
export const consent = (): Consent | null => { if (read === undefined) try { read = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Consent | null; } catch { read = null; } return read; };
export function saveConsent(c: Consent): void { read = c; open = false; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* private mode */ } tell(); }
export function openCookies(): void { open = true; tell(); }
export function closeCookies(): void { open = false; tell(); }
const listen = (f: () => void) => { heard.add(f); return () => { heard.delete(f); }; };
export const useCookiesOpen = (): boolean => useSyncExternalStore(listen, () => open || consent() === null, () => false);
