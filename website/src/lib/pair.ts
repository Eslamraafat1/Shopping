import type { Locale } from '@/config/brand';
import { siteLive, wordKey } from './site-live';

/** Both languages sit side by side in the code, so neither can be missing. Safe on the server and in the browser. */
export type T = (ar: string, en: string) => string;
/** "to" joined to a place name: ل + الجيزة is written للجيزة. */
export const toPlace = (ar: string): string => (ar.startsWith('ال') ? `لل${ar.slice(2)}` : `ل${ar}`);
/** The owner's own words win over the ones in the code. */
export const tFor = (l: Locale): T => (ar, en) => { const own = siteLive()?.words[wordKey(ar, en)]; return l === 'ar' ? own?.[0] ?? ar : own?.[1] ?? en; };
/** The same for a text kept as `{ ar, en }`, and for a title with its description. */
export const say = (l: Locale, x: { ar: string; en: string }): string => tFor(l)(x.ar, x.en);
export const both = (l: Locale, x: readonly [string, string]): string => tFor(l)(x[0], x[1]);
export const wordsOf = (l: Locale, x: { ar: { title: string; description: string }; en: { title: string; description: string } }) => ({ title: tFor(l)(x.ar.title, x.en.title), description: tFor(l)(x.ar.description, x.en.description) });
