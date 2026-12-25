/** Pieces on a clear background, and the walking strip for the tunnel. npx tsx scripts/generate-cutouts.ts [names] */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { openStudio } from './studio/render.mjs';

const out = join(process.cwd(), 'public/images'), code = join(process.cwd(), 'src/images');
const tall: [number, number] = [640, 960], people = ['walk-a', 'walk-b', 'walk-c', 'walk-d', 'walk-e', 'walk-f', 'walk-g', 'walk-h', 'strap-a', 'strap-b', 'strap-c', 'strap-d', 'strap-e', 'stand-a', 'stand-b'];
const list: Record<string, { size: [number, number]; ar: string; en: string; trim?: boolean }> = {
  ...Object.fromEntries(people.map((n) => [`cut-${n}`, { size: tall, ar: 'مجسّم راكب', en: 'Clay figure of a commuter', trim: true }])),
  ...Object.fromEntries(['sit-a', 'sit-b', 'sit-c'].map((n) => [`cut-${n}`, { size: [760, 900] as [number, number], ar: 'مجسّم راكب قاعد', en: 'Clay figure of a seated commuter', trim: true }])),
  'cut-bag': { size: [1200, 1200], ar: 'شنطة ضهر', en: 'A backpack' }, 'cut-bag-xray': { size: [1200, 1200], ar: 'الشنطة تحت الأشعة', en: 'The backpack seen by a scanner' },
  'cut-parcel': { size: [1100, 860], ar: 'طرد كرتون', en: 'A cardboard parcel' }, 'cut-tape': { size: [1100, 860], ar: 'شريط الطرد', en: 'The tape on the parcel' },
  ...Object.fromEntries(['a', 'b', 'c', 'd'].map((n) => [`cut-hand-${n}`, { size: [520, 760] as [number, number], ar: 'إيد ممدودة', en: 'An open hand', trim: true }])),
  'cut-microbus': { size: [1500, 760], ar: 'ميكروباص', en: 'A microbus', trim: true }, 'cut-van': { size: [1500, 760], ar: 'عربية بيضا', en: 'A white van', trim: true },
};
async function main() {
  for (const d of [out, code]) mkdirSync(d, { recursive: true });
  const only = process.argv.slice(2), studio = await openStudio();
  for (const [name, x] of Object.entries(list)) {
    if (only.length && !only.includes(name)) continue;
    const r = await studio.shoot(name, { width: x.size[0], height: x.size[1], passes: 40 }); if (r.errors.some((e) => !e.includes('404'))) console.error(name, r.errors);
    const img = x.trim ? sharp(await sharp(r.buffer).trim({ threshold: 2 }).toBuffer()) : sharp(r.buffer), m = await img.toBuffer({ resolveWithObject: true }), w = m.info.width, h = m.info.height, widths = [...new Set([Math.round(w / 2), w])];
    for (const v of widths) { await sharp(m.data).resize(v).webp({ quality: 82, alphaQuality: 90 }).toFile(join(out, `${name}-${v}.webp`)); await sharp(m.data).resize(v).avif({ quality: 60, effort: 4 }).toFile(join(out, `${name}-${v}.avif`)); }
    writeFileSync(join(code, `${name}.ts`), `// Written by scripts/generate-cutouts.ts\nimport type { Img } from '@/components/ui/pic';\n\nconst image: Img = ${JSON.stringify({ name, width: w, height: h, widths, alt: { ar: x.ar, en: x.en }, blur: '' }, null, 2)};\nexport default image;\n`);
    console.log(name, `${w}x${h}`);
  }
  if (!only.length || only.includes('zoe')) {
    const frames = []; for (let i = 0; i < 12; i++) frames.push(await sharp((await studio.shoot(`zoe-${i}`, { width: 450, height: 600, passes: 24 })).buffer).resize(300, 400).toBuffer());
    await sharp({ create: { width: 3600, height: 400, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(frames.map((input, i) => ({ input, left: i * 300, top: 0 }))).webp({ quality: 80 }).toFile(join(out, 'zoe.webp')); console.log('zoe');
  }
  await studio.close();
}
void main();
