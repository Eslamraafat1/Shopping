import type { Locale } from '@/config/brand';

/** Both languages sit side by side in the code, so neither can be missing. Safe on the server and in the browser. */
export type T = (ar: string, en: string) => string;
/** "to" joined to a place name: ل + الجيزة is written للجيزة. */
export const toPlace = (ar: string): string => (ar.startsWith('ال') ? `لل${ar.slice(2)}` : `ل${ar}`);
export const tFor = (l: Locale): T => (ar, en) => (l === 'ar' ? ar : en);
