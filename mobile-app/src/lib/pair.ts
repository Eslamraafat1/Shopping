import type { Locale } from '@/config/brand';

/** Both languages are written together, so a missing one is a type error. */
export type T = (ar: string, en: string) => string;
export const tFor = (l: Locale): T => (ar, en) => (l === 'ar' ? ar : en);
