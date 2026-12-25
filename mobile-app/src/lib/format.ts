// Copied from website/src/lib/format.ts by website/scripts/sync-contract.mjs. Edit it there.
import type { Locale } from '@/config/brand';

/** Arabic uses Arabic digits everywhere except codes and phone numbers; English uses Latin digits. */
const tag = (l: Locale): string => (l === 'ar' ? 'ar-EG' : 'en-GB');
const TZ = 'Africa/Cairo';
const cache = new Map<string, Intl.NumberFormat | Intl.DateTimeFormat>();
function make<T extends Intl.NumberFormat | Intl.DateTimeFormat>(key: string, f: () => T): T {
  const old = cache.get(key) as T | undefined;
  if (old) return old;
  const made = f(); cache.set(key, made); return made;
}
export const num = (n: number, l: Locale, digits = 0): string => make(`n${l}${digits}`, () => new Intl.NumberFormat(tag(l), { maximumFractionDigits: digits })).format(n);
export const percent = (bp: number, l: Locale): string => make(`p${l}`, () => new Intl.NumberFormat(tag(l), { style: 'percent', maximumFractionDigits: 0 })).format(bp / 10_000);
const names: Record<string, { ar: string; en: string }> = { EGP: { ar: 'جنيه', en: 'EGP' }, SAR: { ar: 'ريال', en: 'SAR' }, AED: { ar: 'درهم', en: 'AED' } };
/** Minor units in, "٤٥ جنيه" or "EGP 45" out. Decimals show only when there are any. */
export function money(minor: number, l: Locale, currency = 'EGP'): string {
  const n = make(`m${l}${minor % 100 ? 2 : 0}`, () => new Intl.NumberFormat(tag(l), { minimumFractionDigits: minor % 100 ? 2 : 0, maximumFractionDigits: 2 })).format(minor / 100);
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
