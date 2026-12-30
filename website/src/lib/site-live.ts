/** What the owner changed from the studio (/admin/studio), on top of what the code says. The server reads it from the database before a page is drawn; the browser gets the same object from a small script at the top of the page. */
export interface LivePic { id: string; w: number; h: number; clear?: boolean }
export type FactKey = 'email' | 'phone' | 'whatsapp' | 'addressAr' | 'addressEn' | 'facebook' | 'instagram' | 'tiktok' | 'linkedin' | 'ios' | 'android' | 'entityAr' | 'entityEn' | 'register' | 'tax';
export type ColourKey = 'mango' | 'sky' | 'pistachio' | 'aubergine';
export interface SiteLive { words: Record<string, [ar: string, en: string]>; pics: Record<string, LivePic>; facts: Partial<Record<FactKey, string>>; colours: Partial<Record<ColourKey, string>>; hidden: string[] }
export const emptySite: SiteLive = { words: {}, pics: {}, facts: {}, colours: {}, hidden: [] };
type Box = { __bm?: SiteLive | undefined };
export const siteLive = (): SiteLive | undefined => (globalThis as Box).__bm;
export const setSiteLive = (s: SiteLive | undefined): void => { (globalThis as Box).__bm = s; };
/** Both languages name a text, so changing it in the code retires an old edit instead of putting it in the wrong place. */
export const wordKey = (ar: string, en: string): string => `${ar}|${en}`;

const channel = (hex: string, at: number): number => parseInt(hex.slice(at, at + 2), 16) / 255;
const light = (hex: string): number => [1, 3, 5].map((i) => { const c = channel(hex, i); return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i]!, 0);
export const contrast = (a: string, b: string): number => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p) as [number, number]; return (x + 0.05) / (y + 0.05); };
/** Line colours carry dark ink; the aubergine carries white. Below 4.5 some people cannot read it. */
export const colourReads = (k: ColourKey, hex: string): boolean => contrast(hex, k === 'aubergine' ? '#ffffff' : '#2b0f25') >= 4.5;
const pale = (hex: string, by: number): string => `#${[1, 3, 5].map((i) => { const c = channel(hex, i); return Math.round((c + (1 - c) * by) * 255).toString(16).padStart(2, '0'); }).join('')}`;
/** The dark theme gets a paler step of the same colour. */
export function colourCss(c: SiteLive['colours']): string {
  const set = Object.entries(c) as [ColourKey, string][]; if (!set.length) return '';
  const dark = set.map(([k, v]) => { let p = pale(v, k === 'aubergine' ? 0.62 : 0.2); if (k === 'aubergine') while (contrast(p, '#2b0f25') < 4.6 && p !== '#ffffff') p = pale(p, 0.2); return `--${k}:${p}`; });
  return `:root{${set.map(([k, v]) => `--${k}:${v}${k === 'aubergine' ? `;--paint-aubergine:${v}` : ''}`).join(';')}}[data-theme='dark']{${dark.join(';')}}`;
}
