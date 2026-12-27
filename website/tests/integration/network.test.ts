import { PGlite } from '@electric-sql/pglite';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { areas, availability, commuters, companies, custodyRecords, matchOffers, networkMembers, points, privateNetworks, seals, shipments, workPreferences } from '@/db/schema';
import type { UserActor } from '@/server/actor';
import { setStore } from '@/server/adapters/storage';
import { runJob } from '@/server/jobs';
import { wantsFor } from '@/server/live';
import * as O from '@/server/operations';
import { requirePhoto, savePhoto, sealPhoto } from '@/server/photos';
import { acceptOffer, codeToShow, confirmShipment, createShipment, dispatch, journey, messageRecipients, myOffers, recipientCode, recipientMove, recipientPoints, recordHandover, sameDayBoard, scan, sealShipment } from '@/server/shipments';
import { testDb } from '../test-db';
import { at, buildWorld, iso, now, parcel } from '../world';

let h: Awaited<ReturnType<typeof testDb>>, w: Awaited<ReturnType<typeof buildWorld>>, shop: UserActor, admin: UserActor, ali: UserActor, mona: UserActor;
const code = async (p: Promise<unknown>): Promise<string> => { try { await p; return 'ok'; } catch (e) { return (e as { code?: string }).code ?? (e as Error).message; } };
beforeAll(async () => {
  h = await testDb(); w = await buildWorld(h.db); shop = await w.company('shop'); admin = await w.staff('admin'); await w.subscribe('shop', ['private_network']);
  ali = await w.commuter('ali', 0, 3, '10:00'); mona = await w.commuter('mona', 0, 3, '11:00');
  const files = new Map<string, Buffer>();
  setStore({ put: async (k, d) => { files.set(k, Buffer.from(d)); }, get: async (k) => files.get(k) ?? null, remove: async (k) => { files.delete(k); } });
});
afterAll(async () => { setStore(null); await h.close(); });

describe('overflow', () => {
  it('asks a company’s own people first, and everyone after its waiting time', async () => {
    const [n] = await h.db.insert(privateNetworks).values({ companyId: 'shop', name: 'Ours' }).returning();
    await h.db.insert(networkMembers).values({ companyId: 'shop', networkId: n!.id, commuterId: 'ali', status: 'approved', isOwnCourier: true });
    await h.db.update(companies).set({ settings: { networkMode: 'private_then_open', ownCouriersFirst: true, overflowAfterMin: 30 } }).where(eq(companies.id, 'shop'));
    const s = await createShipment(h.db, shop, 'shop', parcel(0, 3), 'over', now);
    await confirmShipment(h.db, shop, s.id, now);
    const asked = async () => (await h.db.select().from(matchOffers).where(and(eq(matchOffers.shipmentId, s.id), eq(matchOffers.status, 'open')))).map((o) => o.commuterId).sort();
    const minute = 60_000;
    expect(await asked()).toEqual(['ali']);
    await runJob(h.db, 'match', now + 10 * minute);
    expect(await asked()).toEqual(['ali']);
    await runJob(h.db, 'match', now + 31 * minute);
    expect(await asked()).toEqual(['ali', 'mona']);
    expect((await h.db.select().from(shipments).where(eq(shipments.id, s.id)))[0]!.overflowedAt).toEqual(new Date(now + 31 * minute));
    await h.db.update(companies).set({ settings: { networkMode: 'open', ownCouriersFirst: false, overflowAfterMin: 30 } }).where(eq(companies.id, 'shop'));
  });
});

describe('on demand and full time', () => {
  it('offers an on-demand parcel to someone free nearby, and to nobody whose mode is switched off', async () => {
    const near = await w.commuter('near', 1, 2, '23:00'), far = await w.commuter('far', 1, 2, '23:00');
    await h.db.insert(workPreferences).values([{ commuterId: 'near', onDemandUntil: new Date(at('12:00')), onDemandPointId: 'p0' }, { commuterId: 'far', onDemandUntil: new Date(at('06:00')), onDemandPointId: 'p0' }]);
    const make = async (key: string) => { const s = await createShipment(h.db, shop, 'shop', parcel(0, 2, { mode: 'on_demand' }), key, now); await confirmShipment(h.db, shop, s.id, now); return s; };
    const s = await make('od');
    const [offer] = (await myOffers(h.db, near, now)).filter((o) => o.shipmentId === s.id);
    expect(offer).toBeDefined();
    expect(offer!.addedMinutes).toBeGreaterThan(10);
    expect((await myOffers(h.db, far, now)).filter((o) => o.shipmentId === s.id)).toHaveLength(0);
    expect(await code(acceptOffer(h.db, near, offer!.id, now))).toBe('ok');
    await O.saveSetting(h.db, admin, 'work_policies', { on_demand: { enabled: false, maxParcels: 3 } });
    const s2 = await make('od2');
    expect(await h.db.select().from(matchOffers).where(eq(matchOffers.shipmentId, s2.id))).toHaveLength(0);
    // A full-time shift in the area still covers it.
    await h.db.insert(availability).values({ commuterId: 'far', mode: 'full_time', days: [0], startMin: 360, endMin: 1000, maxParcels: 5, areaIds: ['a'] });
    await dispatch(h.db, s2.id, now);
    expect((await h.db.select().from(matchOffers).where(eq(matchOffers.shipmentId, s2.id))).map((o) => o.commuterId)).toEqual(['far']);
  });
});

describe('photos, journey, scan and recipient', () => {
  it('runs a parcel with a real photo, a readable journey and a code that needs the phone’s last digits', async () => {
    const picture = (await sharp({ create: { width: 900, height: 600, channels: 3, background: '#888' } }).jpeg().toBuffer()).toString('base64');
    const { key } = await savePhoto(shop, picture);
    expect(await code(requirePhoto(key, ali))).toBe('invalid');
    expect(await code(requirePhoto('photo/x/none', shop))).toBe('invalid');
    const s = await createShipment(h.db, shop, 'shop', parcel(0, 3), 'journey', now);
    expect(await code(recipientCode(h.db, s.code, '5678', now))).toBe('not_found');
    await confirmShipment(h.db, shop, s.id, now);
    expect((await recipientPoints(h.db, s.code)).canChange).toBe(true);
    await recipientMove(h.db, s.code, 'p2', now); await recipientMove(h.db, s.code, 'p3', now);
    const offer = (await myOffers(h.db, mona, now)).find((o) => o.shipmentId === s.id)!;
    await acceptOffer(h.db, mona, offer.id, now);
    expect(await code(recipientMove(h.db, s.code, 'p2', now))).toBe('wrong_state');
    const [free] = await h.db.select().from(seals).where(and(eq(seals.companyId, 'shop'), eq(seals.status, 'issued')));
    await sealShipment(h.db, shop, s.id, { sealNumber: free!.number, photoKey: key, contentsMatch: true }, now);
    expect((await sealPhoto(h.db, mona, s.id)).length).toBeGreaterThan(100);
    expect(await code(sealPhoto(h.db, ali, s.id))).toBe('not_found');
    expect((await scan(h.db, mona, free!.number)).next).toBe('pick_up');
    const step = await codeToShow(h.db, shop, s.id);
    await recordHandover(h.db, mona, s.id, { to: 'commuter', sealNumber: free!.number, sealIntact: true, code: step!.code, occurredAt: iso(at('11:02')), clientKey: 'pickup-mona' }, at('11:02'));
    const sent: string[] = [];
    expect(await messageRecipients(h.db, async (m) => { if (m.code === s.code) sent.push(m.to); }, now)).toBeGreaterThan(0);
    expect(await messageRecipients(h.db, async (m) => { sent.push(m.to); }, now)).toBe(0);
    expect(sent).toEqual(['+201012345678']);
    expect(await code(recipientCode(h.db, s.code, '0000', now))).toBe('wrong_code');
    const secret = await recipientCode(h.db, s.code, '5678', now);
    expect((await scan(h.db, mona, s.code.toLowerCase())).next).toBe('give_recipient');
    await recordHandover(h.db, mona, s.id, { to: 'recipient', sealNumber: free!.number, sealIntact: true, code: secret.code, cashReceived: s.cod, occurredAt: iso(at('11:30')), clientKey: 'deliver-mona' }, at('11:30'));
    const j = await journey(h.db, shop, s.id);
    expect(j.custody.map((c) => [c.from.name, c.to.name])).toEqual([[null, 'mona'], ['mona', 'Mona']]);
    expect(j.price?.companyPrice).toBeGreaterThan(0);
    expect(await journey(h.db, mona, s.id)).not.toHaveProperty('price');
    expect(await code(journey(h.db, ali, s.id))).toBe('not_found');
    expect(await h.db.select().from(custodyRecords).where(eq(custodyRecords.shipmentId, s.id))).toHaveLength(2);
    for (let i = 0; i < 3; i++) await code(recipientCode(h.db, s.code, '0000', now));
    expect(await code(recipientCode(h.db, s.code, '5678', now))).toBe('too_many_requests');
  });
});

describe('same-day board and the owner’s edits', () => {
  it('lists only pairs two people can serve today, with a cut-off', async () => {
    await w.commuter('sara', 0, 3, '10:30');
    await h.db.insert(areas).values({ id: 'b', cityId: 'cairo', slug: 'b', nameAr: 'ب', nameEn: 'B', lat: 30.06, lng: 31, live: true });
    await h.db.update(areas).set({ live: true }).where(eq(areas.id, 'a'));
    const p = await O.savePoint(h.db, admin, 'new', { areaId: 'b', kind: 'meeting', nameAr: 'ن', nameEn: 'N', lat: 30.06, lng: 31, opensMin: 480, closesMin: 1320, active: true });
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) await O.savePoint(h.db, admin, `p${n}`, { areaId: 'a', kind: 'meeting', nameAr: 'x', nameEn: 'x', lat: 31, lng: 31, active: false });
    const rows = await sameDayBoard(h.db, now);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ fromPointId: 'p0', toPointId: p.id });
    expect(rows[0]!.cutOff!.getTime()).toBeLessThanOrEqual(at('10:35'));
    expect(await sameDayBoard(h.db, at('20:00'))).toHaveLength(0);
  });
  it('refuses thin public pages, testimonials without consent and changes by others', async () => {
    const t = { name: 'n', role: 'r', published: true };
    expect(await code(O.saveTestimonial(h.db, admin, 'new', t))).toBe('invalid');
    expect(await code(O.saveTestimonial(h.db, admin, 'new', { ...t, consentNote: 'signed form 1' }))).toBe('ok');
    expect(await code(O.saveTestimonial(h.db, shop, 'new', { ...t, consentNote: 'x' }))).toBe('forbidden');
    expect(await code(O.networkMap(h.db, shop, now))).toBe('forbidden');
    expect((await O.networkMap(h.db, admin, now)).areas).toHaveLength(2);
    expect((await O.analytics(h.db, admin)).commuters).toHaveProperty('verified');
    expect((await h.db.select().from(commuters)).length).toBe(5);
  });
});

describe('live updates', () => {
  it('announces through the database and reaches only those allowed', async () => {
    const m = { s: 's1', c: 'shop', u: undefined } as never;
    expect(wantsFor(shop)(m)).toBe(true);
    expect(wantsFor(ali)(m)).toBe(false);
    expect(wantsFor(admin)(m)).toBe(true);
    expect(wantsFor(null, 's1')(m)).toBe(true);
    expect(wantsFor(null, 's2')(m)).toBe(false);
    const client = (h.db as unknown as { $client: PGlite }).$client, heard: string[] = [];
    await client.listen('belmarra_live', (p) => heard.push(p));
    const point = (await h.db.select().from(points).where(eq(points.areaId, 'b')))[0]!.id;
    await createShipment(h.db, shop, 'shop', { ...parcel(0, 3), destinationPointId: point }, 'live', now);
    expect(heard.some((p) => (JSON.parse(p) as { c?: string }).c === 'shop')).toBe(true);
  });
});
