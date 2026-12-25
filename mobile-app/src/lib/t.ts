import type { Locale } from '@/config/brand';
import { tFor, type T } from './pair';
import { usePrefs } from './prefs';

export function useT(): { l: Locale; t: T; rtl: boolean } {
  const { locale: l } = usePrefs();
  return { l, t: tFor(l), rtl: l === 'ar' };
}
