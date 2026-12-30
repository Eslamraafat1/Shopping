import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { users } from '@/db/schema';
import { tFor } from '@/lib/pair';
import { colourCss, colourReads, emptySite, setSiteLive, wordKey, type SiteLive } from '@/lib/site-live';
import { palettes } from '@/components/portal/admin/studio/panels';
import { facts } from '@/config/legal-facts';
import { loadUserActor, type Actor } from '@/server/actor';
import { articleSchema, deleteArticle, listArticles, publishSite, readSiteImage, restoreSite, saveArticle, saveSiteImage, siteCatalogue, siteDesk, siteSchema } from '@/server/site';
import { pulse } from '@/server/operations';
import { testDb } from '../test-db';

let h: Awaited<ReturnType<typeof testDb>>, boss: Actor, support: Actor;
beforeAll(async () => { h = await testDb(); await h.db.insert(users).values([{ id: 'boss', name: 'Boss', email: 'boss@example.test', staffRole: 'admin' }, { id: 'sup', name: 'Sup', email: 'sup@example.test', staffRole: 'support' }]); boss = await loadUserActor(h.db, 'boss'); support = await loadUserActor(h.db, 'sup'); });
afterAll(() => h.close());
afterEach(() => setSiteLive(undefined));
const site = (x: Partial<SiteLive>): SiteLive => ({ ...emptySite, ...x });

describe('the studio', () => {
  it('publishes words that win over the code, in both languages', async () => {
    const key = wordKey('أهلًا', 'Hello'), v = await publishSite(h.db, boss, site({ words: { [key]: ['يا مرحب', 'Welcome'] }, facts: { entityAr: 'شركة التجربة' } }), null);
    expect(tFor('ar')('أهلًا', 'Hello')).toBe('يا مرحب'); expect(tFor('en')('أهلًا', 'Hello')).toBe('Welcome'); expect(tFor('en')('أهلًا', 'Hi')).toBe('Hi');
    expect(facts.ar.entity).toBe('شركة التجربة'); expect(facts.en.tax).toContain('To complete');
    const desk = await siteDesk(h.db, boss); expect(desk.live.words[key]).toEqual(['يا مرحب', 'Welcome']); expect(desk.versions[0]).toMatchObject({ id: v.id, words: 1, pics: 0, by: 'Boss' });
  });
  it('refuses to overwrite what somebody else published, and brings an old version back', async () => {
    const [first] = (await siteDesk(h.db, boss)).versions;
    await expect(publishSite(h.db, boss, site({}), 'not-the-live-one')).rejects.toMatchObject({ code: 'conflict' });
    await publishSite(h.db, boss, site({ hidden: ['bag'] }), first!.id); expect((await siteDesk(h.db, boss)).live.hidden).toEqual(['bag']);
    await restoreSite(h.db, boss, first!.id); const back = await siteDesk(h.db, boss); expect(back.live.hidden).toEqual([]); expect(back.live.facts.entityAr).toBe('شركة التجربة'); expect(back.versions).toHaveLength(3);
  });
  it('is only for administrators', async () => {
    for (const run of [() => siteDesk(h.db, support), () => publishSite(h.db, support, site({}), null), () => siteCatalogue(support), () => listArticles(h.db, support), () => saveSiteImage(h.db, support, 'x'), () => deleteArticle(h.db, support, 'x')]) await expect(run()).rejects.toMatchObject({ code: 'forbidden' });
  });
  it('refuses colours nobody can read on, unsafe links and empty texts', async () => {
    const [last] = (await siteDesk(h.db, boss)).versions;
    await expect(publishSite(h.db, boss, site({ colours: { mango: '#5a3a00' } }), last!.id)).rejects.toMatchObject({ code: 'invalid' });
    for (const bad of [{ facts: { facebook: 'javascript:alert(1)' } }, { words: { 'أ|A': ['', 'x'] } }, { colours: { sky: 'red;}' } }, { hidden: ['crowd'] }, { pics: { '../x': { id: 'a', w: 1, h: 1 } } }]) expect(siteSchema.safeParse({ ...emptySite, ...bad }).success).toBe(false);
    for (const [, , c] of palettes) for (const [k, hex] of Object.entries(c)) expect(colourReads(k as 'mango', hex), `${k} ${hex}`).toBe(true);
    expect(colourCss({ aubergine: '#0f4c5c' })).toMatch(/^:root\{--aubergine:#0f4c5c;--paint-aubergine:#0f4c5c\}\[data-theme='dark'\]\{--aubergine:#[0-9a-f]{6}\}$/);
  });
  it('keeps a real picture in three sizes and nothing else', async () => {
    const png = await sharp({ create: { width: 2000, height: 1000, channels: 4, background: { r: 200, g: 90, b: 10, alpha: 0.4 } } }).png().toBuffer(), i = await saveSiteImage(h.db, boss, png.toString('base64'));
    expect(i).toMatchObject({ w: 1600, h: 800, clear: true }); expect((await sharp(await readSiteImage(h.db, i.id, 480)).metadata()).width).toBe(480);
    await expect(readSiteImage(h.db, i.id, 481)).rejects.toMatchObject({ code: 'not_found' }); await expect(saveSiteImage(h.db, boss, Buffer.from('<svg onload=alert(1)>'.repeat(9)).toString('base64'))).rejects.toMatchObject({ code: 'invalid' });
  });
  it('knows every text it lists, and writes articles in place of built-in ones', async () => {
    const cat = await siteCatalogue(boss); expect(cat.words.length).toBeGreaterThan(1500); expect(cat.words.every(([a, b]) => a && b)).toBe(true);
    const slug = Object.keys(cat.articles)[0]!, before = await listArticles(h.db, boss); expect(before.builtIn.some((a) => a.slug === slug)).toBe(true);
    const a = articleSchema.parse({ topic: 'brand', titleAr: 'عنوان جديد', titleEn: 'New title', answerAr: 'خلاصة طويلة كفاية', answerEn: 'A summary long enough', bodyAr: 'فقرة طويلة كفاية عشان تعدي.', bodyEn: 'A paragraph that is long enough.', imageId: null, published: true });
    await saveArticle(h.db, boss, slug, a); const after = await listArticles(h.db, boss); expect(after.own[0]).toMatchObject({ slug, published: true }); expect(after.builtIn).toHaveLength(before.builtIn.length - 1);
    await deleteArticle(h.db, boss, slug); expect((await listArticles(h.db, boss)).builtIn).toHaveLength(before.builtIn.length);
  });
  it('gives the last day hour by hour', async () => { const p = await pulse(h.db, boss); expect(p.hours).toHaveLength(24); expect(p.events).toEqual([]); });
});
