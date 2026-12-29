import type { Locale } from '@/config/brand';

/** Arabic uses Arabic digits everywhere except codes and phone numbers; English uses Latin digits. */
const tag = (l: Locale): string => (l === 'ar' ? 'ar-EG' : 'en-GB');
const TZ = 'Africa/Cairo';
const cache = new Map<string, Intl.DateTimeFormat>();
function make(key: string, f: () => Intl.DateTimeFormat): Intl.DateTimeFormat {
  const old = cache.get(key);
  if (old) return old;
  const made = f(); cache.set(key, made); return made;
}
/**
 * Written by hand because the first Intl.NumberFormat costs a slow phone about 100 ms, and every page shows a price.
 * tests/unit/format.test.ts compares it with Intl, character by character.
 */
function plain(n: number, l: Locale, min: number, max: number): string {
  const [whole = '0', part = ''] = Math.abs(n).toFixed(max).split('.');
  let rest = part; while (rest.length > min && rest.endsWith('0')) rest = rest.slice(0, -1);
  const text = whole.replace(/\B(?=(\d{3})+$)/g, ',') + (rest ? `.${rest}` : ''), minus = n < 0;
  if (l === 'en') return (minus ? '-' : '') + text;
  return (minus ? '\u061c-' : '') + text.replace(/[\d.,]/g, (c) => (c === ',' ? '٬' : c === '.' ? '٫' : '٠١٢٣٤٥٦٧٨٩'[Number(c)]!));
}
/** Digits exactly as they are, in the script of the page. */
export const digits = (x: string | number, l: Locale): string => (l === 'ar' ? String(x).replace(/\d/g, (c) => '٠١٢٣٤٥٦٧٨٩'[Number(c)]!) : String(x));
export const num = (n: number, l: Locale, digits = 0): string => plain(n, l, 0, digits);
/** Basis points in: 1000 is 10%, 50 is 0.5%. */
export const percent = (bp: number, l: Locale): string => plain(bp / 100, l, 0, 1) + (l === 'ar' ? '٪\u061c' : '%');
const names: Record<string, { ar: string; en: string }> = { EGP: { ar: 'جنيه', en: 'EGP' }, SAR: { ar: 'ريال', en: 'SAR' }, AED: { ar: 'درهم', en: 'AED' } };
/** Minor units in, "٤٥ جنيه" or "EGP 45" out. Decimals show only when there are any. */
export function money(minor: number, l: Locale, currency = 'EGP'): string {
  const n = plain(minor / 100, l, minor % 100 ? 2 : 0, 2);
  const name = names[currency]?.[l] ?? currency;
  return l === 'ar' ? `${n} ${name}` : `${name} ${n}`;
}
type When = string | number | Date;
export const time = (d: When, l: Locale): string => make(`t${l}`, () => new Intl.DateTimeFormat(tag(l), { hour: 'numeric', minute: '2-digit', timeZone: TZ })).format(new Date(d));
export const day = (d: When, l: Locale): string => make(`d${l}`, () => new Intl.DateTimeFormat(tag(l), { weekday: 'short', day: 'numeric', month: 'short', timeZone: TZ })).format(new Date(d));
export const date = (d: When, l: Locale): string => make(`f${l}`, () => new Intl.DateTimeFormat(tag(l), { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ })).format(new Date(d));
export const when = (d: When, l: Locale): string => `${day(d, l)}${l === 'ar' ? '، ' : ', '}${time(d, l)}`;
export const clock = (min: number, l: Locale): string => time(Date.UTC(2026, 0, 5, 0, min) - 2 * 3_600_000, l);
export const weekdays = (l: Locale): string[] => Array.from({ length: 7 }, (_, i) => make(`w${l}`, () => new Intl.DateTimeFormat(tag(l), { weekday: 'long', timeZone: 'UTC' })).format(new Date(Date.UTC(2026, 0, 4 + i))));
