'use client';
import { useLocale } from 'next-intl';
import type { Locale } from '@/config/brand';

/** Both languages sit side by side in the code, so neither can be missing. */
export type T = (ar: string, en: string) => string;
export const tFor = (l: Locale): T => (ar, en) => (l === 'ar' ? ar : en);
export function useT(): { l: Locale; t: T } {
  const l = useLocale() as Locale;
  return { l, t: tFor(l) };
}
