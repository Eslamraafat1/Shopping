'use client';
import { useLocale } from 'next-intl';
import type { Locale } from '@/config/brand';
import { tFor, type T } from './pair';

export function useT(): { l: Locale; t: T } {
  const l = useLocale() as Locale;
  return { l, t: tFor(l) };
}
