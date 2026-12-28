import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { and, eq } from 'drizzle-orm';
import { areas, auditLogs, commuters, companies, companyDocuments, companyMembers, pickupAddresses, shipments, users } from '@/db/schema';
import { loadUserActor, type UserActor } from '@/server/actor';
import { setStore } from '@/server/adapters/storage';
import * as O from '@/server/operations';
import * as D from '@/server/papers';
import { commuterHome, deleteAccount } from '@/server/people';
import * as S from '@/server/shipments';
import { testDb } from '../test-db';
import { at, buildWorld, iso, now, parcel } from '../world';

let h: Awaited<ReturnType<typeof testDb>>, w: Awaited<ReturnType<typeof buildWorld>>, shop: UserActor, rival: UserActor, clerk: UserActor, support: UserActor, finance: UserActor, photo: string;
const files = new Map<string, Buffer>();
const fail = async (p: Promise<unknown>) => { try { await p; return { code: 'ok' }; } catch (e) { const { code, details } = e as { code?: string; details?: unknown }; if (!code) throw e; return { code, details }; } };
beforeAll(async () => {
  h = await testDb(); w = await buildWorld(h.db);
  setStore({ put: async (k, d) => { files.set(k, Buffer.from(d)); }, get: async (k) => files.get(k) ?? null, remove: async (k) => { files.delete(k); } });
  shop = await w.company('shop'); rival = await w.company('rival'); support = await w.staff('support'); finance = await w.staff('finance');
  await h.db.insert(users).values({ id: 'clerk', name: 'clerk', email: 'clerk@example.test' });
  await h.db.insert(companyMembers).values({ companyId: 'shop', userId: 'clerk', role: 'staff' });
  clerk = await loadUserActor(h.db, 'clerk');
  photo = (await sharp({ create: { width: 300, height: 200, channels: 3, background: '#0a7' } }).jpeg().toBuffer()).toString('base64');
});
afterAll(() => { setStore(null); return h.close(); });

describe('company papers', () => {
  it('are uploaded by the owner only, encrypted, and each view is logged', async () => {
    expect((await fail(D.uploadPaper(h.db, clerk, 'shop', 'tax_card', photo, now))).code).toBe('forbidden');
    expect((await fail(D.uploadPaper(h.db, rival, 'shop', 'tax_card', photo, now))).code).toBe('not_found');
    const first = await D.uploadPaper(h.db, shop, 'shop', 'tax_card', photo, now), second = await D.uploadPaper(h.db, shop, 'shop', 'tax_card', photo, now);
    expect((await D.listPapers(h.db, shop, 'shop')).map((p) => p.id)).toEqual([second.id]);
    expect([...files.keys()]).toEqual([`company/${second.id}`]);
    expect([...files.values()][0]!.toString()).toMatch(/^[\w-]+$/);
    expect((await fail(D.viewPaper(h.db, support, first.id))).code).toBe('not_found');
    for (const who of [shop, finance]) expect((await fail(D.viewPaper(h.db, who, second.id))).code).toBe('forbidden');
    expect((await D.viewPaper(h.db, support, second.id)).length).toBeGreaterThan(100);
    expect(await h.db.select().from(auditLogs).where(and(eq(auditLogs.action, 'company_paper.viewed'), eq(auditLogs.targetId, second.id)))).toHaveLength(1);
  });
  it('are needed for the first verification, not for reopening', async () => {
    await h.db.update(companies).set({ status: 'pending', verifiedAt: null }).where(eq(companies.id, 'shop'));
    // A tax card does not say who the owner is.
    expect(await fail(O.setCompanyStatus(h.db, support, 'shop', 'verified'))).toEqual({ code: 'conflict', details: { reason: 'no_paper' } });
    await D.uploadPaper(h.db, shop, 'shop', 'owner_id', photo, now);
    expect((await O.setCompanyStatus(h.db, support, 'shop', 'verified')).status).toBe('verified');
    expect((await D.listPapers(h.db, shop, 'shop')).every((p) => p.status === 'accepted')).toBe(true);
    expect(await D.deleteExpiredPapers(h.db, now + 89 * 86_400_000)).toBe(0);
    expect(await D.deleteExpiredPapers(h.db, now + 91 * 86_400_000)).toBe(2);
    expect(files.size).toBe(0);
    await O.setCompanyStatus(h.db, support, 'shop', 'suspended');
    expect((await fail(O.setCompanyStatus(h.db, support, 'shop', 'verified'))).code).toBe('ok');
  });
});

describe('pickup address', () => {
  const text = '12 Test Street, second floor';
  const carry = async (a: UserActor, id: string) => (await commuterHome(h.db, a)).carrying.find((c) => c.shipmentId === id);
  let mine: string, id: string, open: UserActor;
  it('is saved encrypted, by the owner', async () => {
    expect((await fail(D.addAddress(h.db, clerk, 'shop', { label: 'Workshop', areaId: 'a', address: text }))).code).toBe('forbidden');
    mine = (await D.addAddress(h.db, shop, 'shop', { label: 'Workshop', areaId: 'a', address: text })).id;
    expect(JSON.stringify(await h.db.select().from(pickupAddresses))).not.toContain('Test Street');
    expect((await D.listAddresses(h.db, clerk, 'shop'))[0]).toMatchObject({ label: 'Workshop', address: text });
    expect((await fail(D.listAddresses(h.db, rival, 'shop'))).code).toBe('not_found');
  });
  it('is refused when it is someone else’s, in another area, or replaces a partner shop', async () => {
    await h.db.insert(areas).values({ id: 'b', cityId: 'cairo', slug: 'b', nameAr: 'ب', nameEn: 'B', lat: 30.3, lng: 31 });
    const far = (await D.addAddress(h.db, shop, 'shop', { label: 'Far', areaId: 'b', address: text })).id;
    const field = { code: 'invalid', details: { field: 'pickupAddressId' } };
    expect(await fail(S.createShipment(h.db, shop, 'shop', parcel(0, 3, { pickupAddressId: far }), undefined, now))).toEqual(field);
    expect(await fail(S.createShipment(h.db, rival, 'rival', parcel(0, 3, { pickupAddressId: mine }), undefined, now))).toEqual(field);
    expect(await fail(S.createShipment(h.db, shop, 'shop', parcel(4, 8, { pickupAddressId: mine }), undefined, now))).toEqual(field);
  });
  it('is offered only to a commuter who agreed to collect from addresses, without the address', async () => {
    const strict = await w.commuter('strict', 0, 3, '08:00'); open = await w.commuter('open', 0, 3, '09:00');
    expect((await h.db.select().from(commuters).where(eq(commuters.id, 'open')))[0]!.publicPointsOnly).toBe(true);
    await D.setPublicPointsOnly(h.db, open, false);
    const s = await S.createShipment(h.db, shop, 'shop', parcel(0, 3, { pickupAddressId: mine }), undefined, now); id = s.id;
    await S.confirmShipment(h.db, shop, id, now);
    expect(await S.myOffers(h.db, strict, now)).toHaveLength(0);
    const offers = await S.myOffers(h.db, open, now);
    expect(offers).toMatchObject([{ shipmentId: id, atAddress: true }]);
    expect(JSON.stringify(offers)).not.toContain('Test Street');
    await S.acceptOffer(h.db, open, offers[0]!.id, now);
  });
  it('appears from sealing until pickup, and cannot be removed meanwhile', async () => {
    expect(await carry(open, id)).toMatchObject({ atAddress: true, pickupAddress: null });
    await S.sealShipment(h.db, shop, id, { sealNumber: 'shop-seal-0', photoKey: 'photo', contentsMatch: true }, now);
    expect(await carry(open, id)).toMatchObject({ pickupAddress: text });
    expect(await fail(D.removeAddress(h.db, shop, 'shop', mine))).toEqual({ code: 'conflict', details: { reason: 'address_in_use' } });
    const { code } = (await S.codeToShow(h.db, shop, id))!;
    await S.recordHandover(h.db, open, id, { to: 'commuter', sealNumber: 'shop-seal-0', sealIntact: true, code, occurredAt: iso(at('09:00')), clientKey: 'papers-key-1' }, at('09:00'));
    expect(await carry(open, id)).toMatchObject({ pickupAddress: null });
    await D.removeAddress(h.db, shop, 'shop', mine);
    expect((await h.db.select().from(shipments).where(eq(shipments.id, id)))[0]!.pickupAddressId).toBeNull();
  });
  it('goes, with the papers, when the owner closes the account', async () => {
    const owner = await w.company('leaving');
    await D.uploadPaper(h.db, owner, 'leaving', 'owner_id', photo, now); await D.addAddress(h.db, owner, 'leaving', { label: 'Home', areaId: 'a', address: text });
    await deleteAccount(h.db, owner);
    expect(await h.db.select().from(companyDocuments).where(eq(companyDocuments.companyId, 'leaving'))).toHaveLength(0);
    expect(await h.db.select().from(pickupAddresses).where(eq(pickupAddresses.companyId, 'leaving'))).toHaveLength(0);
    expect(files.size).toBe(0);
  });
});
