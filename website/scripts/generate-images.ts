/**
 * Makes every picture in `images.manifest.ts` and exports AVIF and WebP in the sizes the site asks for.
 *
 *   npm run images                 render everything in the clay studio (free, needs Chrome)
 *   npm run images -- fashion shoes     only these
 *   npm run images -- --from-masters    export again from saved masters
 *   IMAGE_PROVIDER=openai IMAGE_SPEND=yes npm run images -- fashion     ask a paid provider instead
 *
 * A paid provider is never called unless IMAGE_SPEND=yes, and never for more than IMAGE_LIMIT pictures (10).
 */
import './env.mjs';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { pictures, STYLE, type Picture } from './images.manifest';
import { openStudio } from './studio/render.mjs';

const root = process.cwd(), out = join(root, 'public/images'), code = join(root, 'src/images'), masters = process.env.IMAGE_MASTERS ?? join(root, '.masters');
export const WIDTHS = [480, 800, 1200, 1800];
type Provider = 'openai' | 'gemini' | 'fal' | 'replicate';

const json = async (url: string, headers: Record<string, string>, body: unknown) => {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(180_000) });
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return (await res.json()) as Record<string, unknown>;
};
const download = async (url: unknown) => { if (typeof url !== 'string') throw new Error('The provider returned no picture'); const res = await fetch(url, { signal: AbortSignal.timeout(60_000) }); if (!res.ok) throw new Error(`Picture download failed: ${res.status}`); return Buffer.from(await res.arrayBuffer()); };
const need = (name: string) => { const v = process.env[name]; if (!v) throw new Error(`${name} is not set`); return v; };
const base = (fallback: string) => process.env.IMAGE_API_BASE ?? fallback;

export async function ask(provider: Provider, picture: Picture): Promise<Buffer> {
  const prompt = `${picture.prompt} ${STYLE}`, [w, h] = picture.size ?? [1800, 1200], shape = w > h ? 'wide' : w < h ? 'tall' : 'square', model = process.env.IMAGE_MODEL;
  if (provider === 'openai') {
    const r = await json(`${base('https://api.openai.com')}/v1/images/generations`, { authorization: `Bearer ${need('OPENAI_API_KEY')}` }, { model: model ?? 'gpt-image-2.6-sunburst', prompt, size: { wide: '1536x1024', tall: '1024x1536', square: '1024x1024' }[shape], n: 1 });
    return Buffer.from((r.data as { b64_json: string }[])[0]!.b64_json, 'base64');
  }
  if (provider === 'gemini') {
    const r = await json(`${base('https://generativelanguage.googleapis.com')}/v1beta/interactions`, { 'x-goog-api-key': need('GEMINI_API_KEY'), 'api-revision': '2026-05-20' }, { model: model ?? 'gemini-nano-banana-3', input: prompt, response_format: { type: 'image', aspect_ratio: { wide: '3:2', tall: '9:16', square: '1:1' }[shape] } });
    const part = (r.steps as { type: string; content?: { type: string; data?: string }[] }[]).filter((s) => s.type === 'model_output').flatMap((s) => s.content ?? []).find((c) => c.type === 'image');
    if (!part?.data) throw new Error('Gemini returned no picture'); return Buffer.from(part.data, 'base64');
  }
  if (provider === 'fal') {
    const auth = { authorization: `Key ${need('FAL_KEY')}` };
    let r = await json(`${base('https://queue.fal.run')}/${model ?? 'fal-ai/nano-banana-2'}`, auth, { prompt });
    if (typeof r.status_url === 'string') { const { status_url, response_url } = r as { status_url: string; response_url: string }; for (let i = 0; ; i++) { if (i > 90) throw new Error('fal took too long'); const s = (await (await fetch(status_url, { headers: auth })).json()) as { status: string }; if (s.status === 'COMPLETED') break; if (s.status !== 'IN_QUEUE' && s.status !== 'IN_PROGRESS') throw new Error(`fal: ${s.status}`); await new Promise((d) => setTimeout(d, 2000)); } r = (await (await fetch(response_url, { headers: auth })).json()) as Record<string, unknown>; }
    return download((r.images as { url: string }[] | undefined)?.[0]?.url);
  }
  const auth = { authorization: `Bearer ${need('REPLICATE_API_TOKEN')}` };
  let r = await json(`${base('https://api.replicate.com')}/v1/models/${model ?? 'black-forest-labs/flux-schnell'}/predictions`, { ...auth, prefer: 'wait' }, { input: { prompt } });
  for (let i = 0; r.status !== 'succeeded'; i++) { if (r.status === 'failed' || r.status === 'canceled' || i > 90) throw new Error(`Replicate: ${String(r.error ?? r.status)}`); await new Promise((d) => setTimeout(d, 2000)); r = (await (await fetch((r.urls as { get: string }).get, { headers: auth })).json()) as Record<string, unknown>; }
  return download(Array.isArray(r.output) ? r.output[0] : r.output);
}

/** One file per picture in src/images, so a component only ever carries the pictures it shows. */
export async function publish(picture: Picture, master: Buffer) {
  const [w, h] = picture.size ?? [1800, 1200], sized = await sharp(master).resize(w, h, { fit: 'cover' }).toBuffer(), widths = [...WIDTHS.filter((x) => x < w), ...(w > 1800 ? [w] : WIDTHS.includes(w) ? [w] : [w])].filter((x, i, a) => a.indexOf(x) === i);
  for (const width of widths) { const img = sharp(sized).resize(width); await img.clone().avif({ quality: 56, effort: 4 }).toFile(join(out, `${picture.name}-${width}.avif`)); await img.clone().webp({ quality: 78 }).toFile(join(out, `${picture.name}-${width}.webp`)); }
  const blur = `data:image/webp;base64,${(await sharp(sized).resize(20).webp({ quality: 40 }).toBuffer()).toString('base64')}`;
  writeFileSync(join(code, `${picture.name}.ts`), `// Written by scripts/generate-images.ts\nimport type { Img } from '@/components/ui/pic';\n\nconst image: Img = ${JSON.stringify({ name: picture.name, width: w, height: h, widths, alt: picture.alt, blur }, null, 2)};\nexport default image;\n`);
}

async function main() {
  const args = process.argv.slice(2), only = args.filter((a) => !a.startsWith('--')), saved = args.includes('--from-masters'), provider = process.env.IMAGE_PROVIDER as Provider | undefined;
  const list = pictures.filter((x) => !only.length || only.includes(x.name)); for (const n of only) if (!pictures.some((x) => x.name === n)) throw new Error(`No picture called ${n}`);
  if (provider) { if (process.env.IMAGE_SPEND !== 'yes') throw new Error('A paid provider is chosen. Set IMAGE_SPEND=yes to allow spending.'); const limit = Number(process.env.IMAGE_LIMIT ?? 10); if (list.length > limit) throw new Error(`${list.length} pictures asked for, IMAGE_LIMIT is ${limit}.`); }
  for (const d of [out, code, masters]) mkdirSync(d, { recursive: true });
  let studio: Awaited<ReturnType<typeof openStudio>> | undefined; const failed: string[] = [];
  for (const picture of list) {
    const file = join(masters, `${picture.name}.png`), [width, height] = picture.size ?? [1800, 1200], start = Date.now();
    try {
      let master: Buffer;
      if (saved && existsSync(file)) master = readFileSync(file);
      else { master = provider ? await ask(provider, picture) : (await (studio ??= await openStudio()).shoot(picture.scene ?? picture.name, { width, height, passes: picture.passes ?? 40 })).buffer; writeFileSync(file, master); }
      await publish(picture, master); console.log(`${picture.name}  ${((Date.now() - start) / 1000).toFixed(1)}s`);
    } catch (e) { failed.push(picture.name); console.error(`${picture.name}  FAILED: ${(e as Error).message}`); }
  }
  await studio?.close(); if (failed.length) { console.error(`Not made: ${failed.join(', ')}`); process.exitCode = 1; } else console.log(`${list.length} pictures ready`);
}
if (process.argv[1]?.includes('generate-images')) void main();
