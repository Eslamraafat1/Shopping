import type { Locale } from '@/config/brand';

/** Both languages sit side by side in the code, so neither can be missing. Safe on the server and in the browser. */
export type T = (ar: string, en: string) => string;
export const tFor = (l: Locale): T => (ar, en) => (l === 'ar' ? ar : en);
