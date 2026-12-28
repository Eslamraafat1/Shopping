import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { eq } from 'drizzle-orm';
import { notifications } from '@/db/schema';
import type { UserActor } from '@/server/actor';
import { setStore } from '@/server/adapters/storage';
import { commuterHome, deleteAccount, inbox, listConversations, markRead, openConversation, readConversation, sendMessage } from '@/server/people';
import { carrierFace, myFace, saveFace } from '@/server/photos';
import * as S from '@/server/shipments';
import type { Handover } from '@/contract/shipments';
import { noticeWords } from '@/lib/labels';
import { testDb } from '../test-db';
import { at, buildWorld, iso, now, parcel } from '../world';

let h: Awaited<ReturnType<typeof testDb>>, w: Awaited<ReturnType<typeof buildWorld>>, shop: UserActor, rival: UserActor, ali: UserActor, sara: UserActor, p4: UserActor;
const files = new Map<string, Buffer>(), kinds = async (u: UserActor) => (await inbox(h.db, u)).map((n) => n.kind);
const code = async (p: Promise<unknown>): Promise<string> => { try { await p; return 'ok'; } catch (e) { return (e as { code?: string }).code ?? (e as Error).message; } };
let seq = 0;
const start = async (from: number, to: number) => S.confirmShipment(h.db, shop, (await S.createShipment(h.db, shop, 'shop', parcel(from, to, { cod: 0 }), undefined, now)).id, now);
const accept = async (a: UserActor, id: string) => S.acceptOffer(h.db, a, (await S.myOffers(h.db, a, now)).find((o) => o.shipmentId === id)!.id, now);
const seal = (id: string, n: number) => S.sealShipment(h.db, shop, id, { sealNumber: `shop-seal-${n}`, photoKey: 'photo', contentsMatch: true }, now);
const hand = async (giver: UserActor, taker: UserActor, id: string, n: number, to: Handover['to'], time: string) => S.recordHandover(h.db, taker, id, { to, sealNumber: `shop-seal-${n}`, sealIntact: true, code: (await S.codeToShow(h.db, giver, id))!.code, occurredAt: iso(at(time)), clientKey: `notice-key-${++seq}` }, at(time));
beforeAll(async () => {
  h = await testDb(); w = await buildWorld(h.db);
  setStore({ put: async (k, d) => { files.set(k, Buffer.from(d)); }, get: async (k) => files.get(k) ?? null, remove: async (k) => { files.delete(k); } });
  shop = await w.company('shop'); rival = await w.company('rival'); p4 = await w.operator('p4'); await w.fund('shop', 500_000);
});
afterAll(() => { setStore(null); return h.close(); });

describe('what we said we would tell people', () => {
  it('tells the shop when someone agrees, once until it looks, and the carrier when it is sealed', async () => {
    ali = await w.commuter('ali', 0, 3, '08:00'); const adam = await w.commuter('adam', 0, 3, '09:00');
    const [a, b] = [await start(0, 3), await start(0, 3)];
    await accept(ali, a.id); await accept(adam, b.id);
    expect(await kinds(shop)).toEqual(['matched']);
    await seal(a.id, 0);
    expect((await kinds(ali)).filter((k) => k === 'sealed')).toHaveLength(1);
    await hand(shop, ali, a.id, 0, 'commuter', '08:00');
    await S.failHandover(h.db, ali, a.id, 'no_answer');
    expect(await kinds(shop)).toContain('handover_failed');
    await S.rescheduleHandover(h.db, shop, a.id, new Date(at('20:00')), at('09:00'));
    expect(await kinds(ali)).toContain('try_again');
    await S.failHandover(h.db, ali, a.id, 'no_answer');
    await S.startReturn(h.db, shop, a.id);
    expect(await kinds(ali)).toContain('bring_back');
    await markRead(h.db, shop);
    expect((await inbox(h.db, shop)).every((n) => n.readAt)).toBe(true);
  });
  it('tells the second carrier of a relay when the parcel is at the shop', async () => {
    const omar = await w.commuter('omar', 0, 4, '08:00'); sara = await w.commuter('sara', 4, 7, '12:00');
    const s = await start(0, 7);
    await accept(omar, s.id); await accept(sara, s.id);
    await seal(s.id, 1);
    expect(await kinds(sara)).not.toContain('sealed');
    await hand(shop, omar, s.id, 1, 'commuter', '08:00');
    await hand(omar, p4, s.id, 1, 'point', '08:40');
    expect(await kinds(sara)).toContain('arrived');
  });
  it('has words for every notice in both languages', async () => {
    for (const { kind } of await h.db.select({ kind: notifications.kind }).from(notifications)) expect(noticeWords[kind], kind).toBeDefined();
  });
  it('lets a shop read the answer to its message', async () => {
    const dina = await w.commuter('dina', 3, 6, '08:00'), s = await start(3, 6); await accept(dina, s.id);
    const { id } = await openConversation(h.db, shop, { kind: 'shipment', shipmentId: s.id, body: 'Where are you?' });
    await sendMessage(h.db, dina, id, 'At the gate');
    expect((await inbox(h.db, shop))[0]).toMatchObject({ kind: 'message', data: { conversationId: id } });
    expect((await listConversations(h.db, shop))[0]).toMatchObject({ id, about: 'Two cotton shirts', last: 'At the gate' });
    expect((await readConversation(h.db, shop, id)).items).toHaveLength(2);
    expect((await inbox(h.db, shop))[0]).toMatchObject({ kind: 'message', readAt: expect.any(Date) as Date });
    expect(await code(readConversation(h.db, rival, id))).toBe('not_found');
  });
});

describe('a commuter photo', () => {
  it('is optional, encrypted, and seen only by the company whose parcel they have', async () => {
    const nour = await w.commuter('nour', 5, 7, '08:00'), s = await start(5, 7);
    const offers = await S.myOffers(h.db, nour, now);
    expect(offers.map((o) => o.shipmentId)).toContain(s.id);
    await accept(nour, s.id);
    expect((await S.journey(h.db, shop, s.id)).legs[0]).toMatchObject({ name: 'nour', photo: false });
    const image = (await sharp({ create: { width: 900, height: 900, channels: 3, background: '#a70' } }).jpeg().toBuffer()).toString('base64');
    await saveFace(h.db, nour, image);
    expect([...files.values()][0]!.toString()).toMatch(/^[\w-]+$/);
    expect((await commuterHome(h.db, nour)).hasPhoto).toBe(true);
    expect((await myFace(h.db, nour)).length).toBeGreaterThan(100);
    expect((await S.journey(h.db, shop, s.id)).legs[0]).toMatchObject({ photo: true });
    expect((await S.journey(h.db, nour, s.id)).legs[0]).toMatchObject({ photo: false });
    expect((await carrierFace(h.db, shop, s.id, 0)).length).toBeGreaterThan(100);
    for (const who of [rival, ali]) expect(await code(carrierFace(h.db, who, s.id, 0))).toBe('not_found');
    await seal(s.id, 2); await hand(shop, nour, s.id, 2, 'commuter', '08:00');
    const mine = (await S.codeToShow(h.db, shop, s.id));
    expect(mine).toBeNull();
    await saveFace(h.db, nour, null);
    expect(files.size).toBe(0);
    expect(await code(carrierFace(h.db, shop, s.id, 0))).toBe('not_found');
  });
  it('goes with the account', async () => {
    const lina = await w.commuter('lina', 0, 3, '08:00');
    await saveFace(h.db, lina, (await sharp({ create: { width: 90, height: 90, channels: 3, background: '#a70' } }).jpeg().toBuffer()).toString('base64'));
    await deleteAccount(h.db, lina);
    expect(files.size).toBe(0);
    expect(await h.db.select().from(notifications).where(eq(notifications.userId, lina.userId))).toHaveLength(0);
  });
});
