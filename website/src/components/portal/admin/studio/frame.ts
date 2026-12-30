import { colourCss, wordKey, type SiteLive } from '@/lib/site-live';

/** Reaches into the previewed page, which is our own site on our own address. Visitors never download any of this: the public pages know nothing about the studio. */
export type Hit = { kind: 'word'; key: string } | { kind: 'pic'; name: string } | { kind: 'none' };
export type Catalogue = { words: [string, string][]; pics: { name: string; w: number; h: number; small: number }[] };
/** Headlines may be cut into pieces for animation, so texts are compared without their spaces. */
const bare = (s: string): string => s.replace(/[\s\u200b-\u200f\u061c]+/g, '');
export const current = (site: SiteLive, key: string, ar: string, en: string): [string, string] => site.words[key] ?? [ar, en];
export function indexOf(cat: Catalogue, site: SiteLive, l: 'ar' | 'en'): Map<string, string> {
  const m = new Map<string, string>();
  for (const [ar, en] of cat.words) { const key = wordKey(ar, en), text = bare(current(site, key, ar, en)[l === 'ar' ? 0 : 1]); if (text && !m.has(text)) m.set(text, key); }
  return m;
}
const textsIn = (e: Element): Text[] => { const all: Text[] = [], walk = e.ownerDocument.createTreeWalker(e, 4); while (walk.nextNode()) { const n = walk.currentNode as Text; if (n.data.trim()) all.push(n); } return all; };
/** Two texts side by side can spell a third one, as the home headline spells the slogan. Then the pieces are the real texts, not the whole. */
const inPieces = (e: Element, known: (t: string) => boolean): boolean => { const all = textsIn(e); return all.length > 1 && all.every((n) => known(bare(n.data))); };
const under = (n: Text, x: number, y: number): boolean => { const r = n.ownerDocument.createRange(); r.selectNodeContents(n); return [...r.getClientRects()].some((b) => x >= b.left - 6 && x <= b.right + 6 && y >= b.top - 6 && y <= b.bottom + 6); };
/** The text around a point: the smallest element, or loose piece of text, that is a whole entry. */
export function hitAt(doc: Document, x: number, y: number, index: Map<string, string>): { hit: Hit; el: Element | null } {
  const stack = doc.elementsFromPoint(x, y);
  for (const start of stack) {
    for (let e: Element | null = start, up = 0; e && e !== doc.body && up < 6; e = e.parentElement, up++) {
      const text = e.textContent ?? ''; if (text.length > 6000) break;
      const whole = index.get(bare(text)); if (whole && !inPieces(e, (t) => index.has(t))) return { hit: { kind: 'word', key: whole }, el: e };
      if (up === 0) for (const n of [...e.childNodes].filter((c): c is Text => c.nodeType === 3 && !!(c as Text).data.trim()).sort((a, b) => Number(under(b, x, y)) - Number(under(a, x, y)))) { const part = index.get(bare(n.data)); if (part) return { hit: { kind: 'word', key: part }, el: e }; }
    }
    if (start instanceof (doc.defaultView as Window & typeof globalThis).HTMLImageElement && start.dataset.pic && !start.dataset.pic.startsWith('own:')) return { hit: { kind: 'pic', name: start.dataset.pic }, el: start };
  }
  return { hit: { kind: 'none' }, el: null };
}
function write(e: Element, was: string, text: string): void {
  const nodes: Text[] = [], walk = e.ownerDocument.createTreeWalker(e, 4); while (walk.nextNode()) nodes.push(walk.currentNode as Text);
  const one = nodes.find((n) => bare(n.data) === was), full = nodes.filter((n) => n.data.trim());
  if (one) one.data = text; else if (full.length) { full[0]!.data = text; for (const n of full.slice(1)) n.data = ''; } else e.textContent = text;
}
/** Shows the draft in the page that is open, without publishing anything. */
export function show(win: Window, cat: Catalogue, from: SiteLive, to: SiteLive, l: 'ar' | 'en'): void {
  const doc = win.document, i = l === 'ar' ? 0 : 1, change = new Map<string, string>(), known = new Set(cat.words.map(([ar, en]) => bare(current(from, wordKey(ar, en), ar, en)[i])));
  for (const [ar, en] of cat.words) { const k = wordKey(ar, en), a = current(from, k, ar, en)[i], b = current(to, k, ar, en)[i]; if (a !== b) change.set(bare(a), b); }
  if (change.size) {
    const all = [...doc.body.querySelectorAll('*')].filter((e) => !/^(SCRIPT|STYLE|SVG)$/i.test(e.tagName));
    for (const e of all) { const t = bare(e.textContent ?? ''), next = change.get(t); if (next && !inPieces(e, (x) => known.has(x)) && ![...e.children].some((c) => bare(c.textContent ?? '') === t)) { write(e, t, next); continue; } for (const n of e.childNodes) if (n.nodeType === 3) { const own = change.get(bare((n as Text).data)); if (own) (n as Text).data = own; } }
  }
  for (const img of doc.querySelectorAll<HTMLImageElement>('img[data-pic]')) {
    const name = img.dataset.pic!, a = from.pics[name]?.id, b = to.pics[name]; if (a === b?.id) continue;
    img.closest('picture')?.querySelectorAll('source').forEach((s) => s.remove());
    img.removeAttribute('srcset'); img.src = b ? `/api/site-image/${b.id}/960` : `/images/${name}-${cat.pics.find((p) => p.name === name)?.small ?? 480}.webp`; img.style.objectFit = b?.clear ? 'contain' : 'cover'; img.style.backgroundImage = 'none';
  }
  let paint = doc.getElementById('bm-colours'); if (!paint) { paint = doc.createElement('style'); paint.id = 'bm-colours'; doc.body.append(paint); } paint.textContent = `${colourCss(to.colours)}${to.hidden.map((id) => `section#${id}[data-station]{display:none!important}`).join('')}`;
  (win as Window & { __bm?: SiteLive }).__bm = to;
}
export const outline = '.cookie-note{display:none!important}html.bm-edit *{cursor:pointer!important}.bm-hot{outline:4px dashed #ffa91f!important;outline-offset:6px;border-radius:4px}.bm-on{outline:4px solid #1fa9d6!important;outline-offset:6px;border-radius:4px}';
