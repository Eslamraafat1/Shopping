import { brand, type Locale } from '@/config/brand';
import { arm, body, lineHues, offsets } from './art';

/** Draws the visitor's own map on a square canvas with the page's own fonts and hands it over as a file. */
export async function saveMap(l: Locale, words: string[]): Promise<void> {
  const S = 1600, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!; await document.fonts.ready;
  const style = getComputedStyle(document.documentElement), display = getComputedStyle(document.querySelector('h2')!).fontFamily, bg = style.getPropertyValue('--bg').trim(), ink = style.getPropertyValue('--ink').trim(), purple = style.getPropertyValue('--aubergine').trim();
  g.fillStyle = bg; g.fillRect(0, 0, S, S); g.save(); g.translate(0, 330); g.scale(S / 1200, S / 1200); g.lineWidth = 6.6; g.lineJoin = 'round'; offsets.forEach((o, i) => { g.strokeStyle = i % 5 === 0 ? purple : lineHues[i % 5]!; for (const d of [arm(o, false), arm(o, true), body(o)]) g.stroke(new Path2D(d)); }); g.fillStyle = '#ffa91f'; g.strokeStyle = '#2b0f25'; g.lineWidth = 9; g.beginPath(); g.arc(600, 628, 40, 0, 7); g.fill(); g.stroke(); g.restore();
  g.fillStyle = ink; g.textAlign = 'center'; g.direction = l === 'ar' ? 'rtl' : 'ltr'; g.font = `800 132px ${display}`; g.fillText(l === 'ar' ? 'وصلت. وهي كمان.' : 'We both arrived.', S / 2, 230, S - 160); g.font = `600 50px ${display}`; words.slice(0, 3).forEach((w, i) => g.fillText(w, S / 2, 1340 + i * 72, S - 160)); g.font = `800 58px ${display}`; g.fillText(brand.name[l], S / 2, 1340 - 86);
  const blob = await new Promise<Blob | null>((done) => { c.toBlob(done, 'image/png'); }); if (!blob) throw new Error('No image'); const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = 'belmarra-map.png'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
