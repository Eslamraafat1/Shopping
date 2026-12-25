import type { Locale } from '@/config/brand';

export const isRtl = (l: Locale): boolean => l === 'ar';
/** The layout direction is fixed when the app starts, so a change of direction needs a restart. */
export const needsRestart = (wanted: Locale, layoutIsRtl: boolean): boolean => isRtl(wanted) !== layoutIsRtl;
/** +1 when things move to the right, -1 when they move to the left. */
export const forward = (l: Locale): 1 | -1 => (isRtl(l) ? -1 : 1);
/** Codes, seal numbers and phones read left to right inside an Arabic sentence. */
export const ltr = (s: string): string => `\u2066${s}\u2069`;
/** Accepts Arabic and Persian digits and gives Latin ones back; everything else is dropped. */
export const digits = (v: string, max = 32): string =>
  v.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0)).replace(/\D/g, '').slice(0, max);
/** An amount typed by a person, in minor units. Null when it is not a number. */
export function toMinor(v: string): number | null {
  const s = v.trim().replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[٫,]/g, '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [whole, part = ''] = s.split('.');
  return Number(whole) * 100 + Number(part.padEnd(2, '0'));
}
/** "08:05" for people: Arabic digits in Arabic. */
export const clockText = (hhmm: string, l: Locale): string => (l === 'ar' ? hhmm.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]!) : hhmm);
export const toClock = (min: number): string => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
export const fromClock = (v: string): number => Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5));
