import { cache, createElement } from 'react';
import { asc, desc, eq, lt, sql } from 'drizzle-orm';
import sharp from 'sharp';
import { z } from 'zod';
import type { Img } from '@/components/ui/pic';
import { articles as builtIn } from '@/content/blog';
import type { Article } from '@/content/types';
import { getDb, openDatabase, type Database } from '@/db/client';
import { auditLogs, siteArticles, siteImages, siteVersions, users } from '@/db/schema';
import { colourReads, emptySite, setSiteLive, type ColourKey, type SiteLive } from '@/lib/site-live';
import { requireStaff, type Actor } from './actor';
import { AppError } from './errors';

type OwnArticle = typeof siteArticles.$inferSelect;
export type SiteArticle = Article & { own?: true };
const building = process.env.NEXT_PHASE === 'phase-production-build';

async function read(db: Database): Promise<{ site: SiteLive; own: OwnArticle[] }> {
  const [[v], own] = await Promise.all([db.select({ value: siteVersions.value }).from(siteVersions).orderBy(desc(siteVersions.createdAt)).limit(1), db.select().from(siteArticles).orderBy(asc(siteArticles.createdAt))]);
  return { site: { ...emptySite, ...v?.value }, own };
}
type Read = Awaited<ReturnType<typeof read>>;
let atBuild: Promise<Read> | undefined;
/** A build reads the owner's changes once, when it is given the real database, so a new release never brings the old words back. A build without one draws the words of the code, and the first refresh puts that right. */
function duringBuild(): Promise<Read> {
  const url = process.env.DATABASE_URL;
  return (atBuild ??= url ? openDatabase(url).then(async (h) => { try { return await read(h.db); } finally { await h.close(); } }) : Promise.resolve({ site: emptySite, own: [] }));
}
const missing = (e: unknown): boolean => [e, (e as { cause?: unknown }).cause].some((x) => (x as { code?: string } | undefined)?.code === '42P01');
const now = cache(async (): Promise<Read> => {
  // A database that has not had this migration yet simply has no changes.
  try { return await (building ? duringBuild() : read(await getDb())); } catch (e) { if (missing(e)) return { site: emptySite, own: [] }; throw e; }
});
/** Before a page is drawn: what the owner changed takes effect for every text, picture and fact on it. */
export async function loadSite(): Promise<void> { setSiteLive((await now()).site); }
/** The page's parameters, once the owner's changes are in place. */
export async function here<P>(params: Promise<P>): Promise<P> { await loadSite(); return params; }

const minutes = (text: string): number => Math.max(1, Math.round(text.split(/\s+/).length / 180));
export const imageOf = (x: { id: string; width: number; height: number }): Img => ({ name: `own:${x.id}`, width: x.width, height: x.height, widths: [480, 960, 1600], alt: { ar: '', en: '' }, blur: '' });
/** The journal: built-in articles, with the owner's in front and in place of the ones they replace. */
export async function journal(): Promise<SiteArticle[]> {
  const { own } = await now(), taken = new Set(own.map((a) => a.slug)), { Markdown } = await import('@/components/pages/markdown');
  const mine: SiteArticle[] = own.filter((a) => a.published).map((a) => {
    const old = builtIn.find((b) => b.slug === a.slug), body = (text: string) => async () => ({ default: () => createElement(Markdown, { text }) });
    return { slug: a.slug, own: true, topic: a.topic, date: old?.date ?? (a.publishedAt ?? a.createdAt).toISOString().slice(0, 10), minutes: minutes(a.bodyAr), img: a.imageId ? `own:${a.imageId}` : old?.img ?? 'read-safe', ar: { title: a.titleAr, description: a.answerAr }, en: { title: a.titleEn, description: a.answerEn }, answer: { ar: a.answerAr, en: a.answerEn }, load: { ar: body(a.bodyAr), en: body(a.bodyEn) } };
  });
  return [...mine, ...builtIn.filter((b) => !taken.has(b.slug))].sort((a, b) => b.date.localeCompare(a.date));
}
export async function articlePicture(name: string): Promise<Img> {
  if (!name.startsWith('own:')) return ((await import(`@/images/${name}`)) as { default: Img }).default;
  return imageOf({ id: name.slice(4), width: 1600, height: 900 });
}

// ---------- what the studio does ----------
const text = z.string().max(6000), id = z.string().regex(/^[\w-]{1,64}$/), fact = z.string().trim().max(300);
const link = z.string().trim().max(300).refine((v) => v === '' || /^https:\/\/[^\s"<>]+$/.test(v), { message: 'https_link' });
const hex = z.string().regex(/^#[0-9a-f]{6}$/i).transform((v) => v.toLowerCase());
export const siteSchema = z.object({
  words: z.record(z.string().min(3).max(12_500), z.tuple([text.refine((v) => v.trim() !== '', { message: 'empty' }), text.refine((v) => v.trim() !== '', { message: 'empty' })])).refine((w) => Object.keys(w).length <= 3000, { message: 'too_many' }),
  pics: z.record(z.string().regex(/^[\w-]{1,80}$/), z.object({ id, w: z.int().min(1).max(4000), h: z.int().min(1).max(4000), clear: z.boolean().optional() })),
  facts: z.object({ email: z.union([z.literal(''), z.email()]), phone: z.string().trim().regex(/^[+\d\s()-]{0,25}$/), whatsapp: z.string().trim().regex(/^[+\d\s()-]{0,25}$/), addressAr: fact, addressEn: fact, facebook: link, instagram: link, tiktok: link, linkedin: link, ios: link, android: link, entityAr: fact, entityEn: fact, register: fact, tax: fact }).partial(),
  colours: z.object({ mango: hex, sky: hex, pistachio: hex, aubergine: hex }).partial(),
  hidden: z.array(z.enum(['signal', 'bag', 'tunnel', 'trip', 'tickets', 'carriages', 'name', 'race', 'escalator', 'junction', 'seal', 'weave', 'fare'])).max(13),
});
const by = (a: Actor): string | null => (a.kind === 'user' ? a.userId : null);
const note = (db: Database, a: Actor, action: string, target: string, data: Record<string, unknown> = {}) => db.insert(auditLogs).values({ actorId: by(a), action, targetKind: 'site', targetId: target, data });
/** Finished pages are thrown away and drawn again with the new words. Outside a running site (in a test) there are none. */
async function refresh(): Promise<void> { try { (await import('next/cache')).revalidatePath('/', 'layout'); } catch (e) { if (!process.env.VITEST) throw e; } }

export async function siteDesk(db: Database, actor: Actor) {
  requireStaff(actor);
  const versions = await db.select({ id: siteVersions.id, at: siteVersions.createdAt, by: users.name, words: sql<number>`(select count(*)::int from jsonb_object_keys(${siteVersions.value}->'words'))`, pics: sql<number>`(select count(*)::int from jsonb_object_keys(${siteVersions.value}->'pics'))` }).from(siteVersions).leftJoin(users, eq(users.id, siteVersions.createdBy)).orderBy(desc(siteVersions.createdAt)).limit(30);
  return { live: (await read(db)).site, versions };
}
/** `base` is the version the editor started from: two people cannot wipe out each other's work without knowing. */
export async function publishSite(db: Database, actor: Actor, value: SiteLive, base: string | null) {
  requireStaff(actor);
  for (const [k, v] of Object.entries(value.colours) as [ColourKey, string][]) if (!colourReads(k, v)) throw new AppError('invalid', { field: k, reason: 'hard_to_read' });
  const done = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(7241)`);
    const [last] = await tx.select({ id: siteVersions.id }).from(siteVersions).orderBy(desc(siteVersions.createdAt)).limit(1);
    if ((last?.id ?? null) !== base) throw new AppError('conflict', { reason: 'site_changed' });
    const [v] = await tx.insert(siteVersions).values({ value, createdBy: by(actor), createdAt: new Date() }).returning({ id: siteVersions.id, at: siteVersions.createdAt });
    // The last hundred are kept.
    const [old] = await tx.select({ at: siteVersions.createdAt }).from(siteVersions).orderBy(desc(siteVersions.createdAt)).offset(100).limit(1);
    if (old) await tx.delete(siteVersions).where(lt(siteVersions.createdAt, old.at));
    return v!;
  });
  await note(db, actor, 'site.published', done.id, { words: Object.keys(value.words).length, pics: Object.keys(value.pics).length });
  setSiteLive(value); await refresh();
  return done;
}
export async function restoreSite(db: Database, actor: Actor, versionId: string) {
  requireStaff(actor);
  const [v] = await db.select({ value: siteVersions.value }).from(siteVersions).where(eq(siteVersions.id, versionId));
  if (!v) throw new AppError('not_found');
  const [last] = await db.select({ id: siteVersions.id }).from(siteVersions).orderBy(desc(siteVersions.createdAt)).limit(1);
  return publishSite(db, actor, siteSchema.parse(v.value), last!.id);
}
export async function saveSiteImage(db: Database, actor: Actor, base64: string) {
  requireStaff(actor);
  try {
    const input = sharp(Buffer.from(base64, 'base64'), { limitInputPixels: 50_000_000 }), { format } = await input.metadata();
    if (!['jpeg', 'png', 'webp', 'heif'].includes(format ?? '')) throw new Error('format');
    const clear = !(await input.stats()).isOpaque, { data, info } = await input.rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
    const [row] = await db.insert(siteImages).values({ data: data.toString('base64'), width: info.width, height: info.height, clear }).returning({ id: siteImages.id });
    return { id: row!.id, w: info.width, h: info.height, clear };
  } catch (e) { if (e instanceof AppError) throw e; throw new AppError('invalid', { reason: 'not_an_image' }); }
}
/** One of three widths, so nobody can ask the server for endless sizes. */
export async function readSiteImage(db: Database, imageId: string, width: number): Promise<Buffer> {
  if (![480, 960, 1600].includes(width)) throw new AppError('not_found');
  const [i] = await db.select({ data: siteImages.data, w: siteImages.width }).from(siteImages).where(eq(siteImages.id, imageId));
  if (!i) throw new AppError('not_found');
  const whole = Buffer.from(i.data, 'base64');
  return i.w <= width ? whole : sharp(whole).resize(width).webp({ quality: 80 }).toBuffer();
}
export const articleSchema = z.object({
  topic: z.enum(['commuter', 'brand', 'carrier', 'everyone']), titleAr: z.string().trim().min(3).max(160), titleEn: z.string().trim().min(3).max(160), answerAr: z.string().trim().min(10).max(600), answerEn: z.string().trim().min(10).max(600),
  bodyAr: z.string().trim().min(20).max(60_000), bodyEn: z.string().trim().min(20).max(60_000), imageId: z.string().max(64).nullable(), published: z.boolean(),
});
export const slugSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(80);
export async function listArticles(db: Database, actor: Actor) {
  requireStaff(actor);
  const own = await db.select().from(siteArticles).orderBy(desc(siteArticles.updatedAt)), taken = new Set(own.map((a) => a.slug));
  return { own, builtIn: builtIn.filter((b) => !taken.has(b.slug)).map((b) => ({ slug: b.slug, topic: b.topic, titleAr: b.ar.title, titleEn: b.en.title, answerAr: b.answer.ar, answerEn: b.answer.en })) };
}
export async function saveArticle(db: Database, actor: Actor, slug: string, v: z.output<typeof articleSchema>) {
  requireStaff(actor);
  const [old] = await db.select({ at: siteArticles.publishedAt }).from(siteArticles).where(eq(siteArticles.slug, slug)), row = { ...v, publishedAt: old?.at ?? (v.published ? new Date() : null) };
  const [a] = await db.insert(siteArticles).values({ slug, ...row }).onConflictDoUpdate({ target: siteArticles.slug, set: { ...row, updatedAt: new Date() } }).returning();
  await note(db, actor, v.published ? 'article.published' : 'article.saved', slug); await refresh();
  return a!;
}
export async function deleteArticle(db: Database, actor: Actor, slug: string): Promise<{ ok: true }> {
  requireStaff(actor);
  if ((await db.delete(siteArticles).where(eq(siteArticles.slug, slug)).returning({ slug: siteArticles.slug })).length === 0) throw new AppError('not_found');
  await note(db, actor, 'article.deleted', slug); await refresh();
  return { ok: true };
}
/** The list the studio searches when a text is clicked. It is read only here, so visitors never download it. */
export async function siteCatalogue(actor: Actor) { requireStaff(actor); return (await import('@/content/words.json')).default as unknown as { words: [string, string][]; pics: { name: string; w: number; h: number; small: number }[]; articles: Record<string, [string, string]> }; }
