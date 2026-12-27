import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, eq, sql } from 'drizzle-orm';
import { apiKeys, companies, identityDocuments, ledgerEntries, matchOffers, shipmentEvents, shipmentLegs, shipments } from '@/db/schema';
import { loadKeyActor, type Actor, type UserActor } from '@/server/actor';
import { sha256, unseal } from '@/server/crypto';
import { balanceOf } from '@/server/ledger';
import { accounts } from '@/engines/ledger';
import * as S from '@/server/shipments';
import type { Handover } from '@/contract/shipments';
import { testDb } from '../test-db';
import { at, buildWorld, iso, now, parcel } from '../world';

let h: Awaited<ReturnType<typeof testDb>>, w: Awaited<ReturnType<typeof buildWorld>>;
let shop: UserActor, rival: UserActor, finance: UserActor, support: UserActor, p4: UserActor;
let seq = 0;
beforeAll(async () => {
  h = await testDb(); w = await buildWorld(h.db);
  shop = await w.company('shop'); rival = await w.company('rival'); finance = await w.staff('finance'); support = await w.staff('support'); p4 = await w.operator('p4');
});
afterAll(() => h.close());
const code = async (p: Promise<unknown>): Promise<string> => { try { await p; return 'ok'; } catch (e) { return (e as { code?: string }).code ?? (e as Error).message; } };
const offerFor = async (a: UserActor, id: string) => (await S.myOffers(h.db, a, now)).find((o) => o.shipmentId === id);
const start = async (from: number, to: number, extra = {}, who: UserActor = shop, company = 'shop') => {
  const s = await S.createShipment(h.db, who, company, parcel(from, to, extra), undefined, now);
  return S.confirmShipment(h.db, who, s.id, now);
};
const accept = async (a: UserActor, id: string) => { const o = await offerFor(a, id); if (!o) throw new Error('no offer'); return S.acceptOffer(h.db, a, o.id, now); };
const step = (sealNumber: string, to: Handover['to'], c: string, time: string, extra: Partial<Handover> = {}): Handover => ({ to, sealNumber, sealIntact: true, code: c, occurredAt: iso(at(time)), clientKey: `key-${++seq}-xxxx`, ...extra });
const shown = async (a: Actor, id: string) => (await S.codeToShow(h.db, a, id))!.code;
const recipientCode = async (id: string) => { const [s] = await h.db.select().from(shipments).where(eq(shipments.id, id)); return unseal(s!.handoverCodeCipher, `shipment-code:${id}`); };
const sealIt = (id: string, n: string) => S.sealShipment(h.db, shop, id, { sealNumber: n, photoKey: 'photo', contentsMatch: true }, now);

describe('one direct parcel, from company to payout', () => {
  let ali: UserActor, sara: UserActor, id: string;
  it('offers it to both fitting commuters and promises same day', async () => {
    ali = await w.commuter('ali', 0, 3, '08:00'); sara = await w.commuter('sara', 0, 3, '09:00');
    const s = await start(0, 3); id = s.id;
    expect(s).toMatchObject({ state: 'matching', promise: 'same_day' });
    const o = (await offerFor(ali, id))!;
    expect(o).toMatchObject({ category: 'fashion', size: 'M', declaredValue: 60_000, weightG: 700 });
    expect(JSON.stringify(o)).not.toMatch(/Mona|2010/);
  });
  it('gives it to exactly one of two people who accept together', async () => {
    const [a, b] = [(await offerFor(ali, id))!, (await offerFor(sara, id))!];
    const r = await Promise.all([code(S.acceptOffer(h.db, ali, a.id, now)), code(S.acceptOffer(h.db, sara, b.id, now))]);
    expect(r.sort()).toEqual(['offer_taken', 'ok']);
    const won = await h.db.select().from(matchOffers).where(and(eq(matchOffers.shipmentId, id), eq(matchOffers.status, 'accepted')));
    expect(won).toHaveLength(1);
  });
  it('cannot be picked up before it is sealed, or with a wrong code', async () => {
    const [leg] = await h.db.select().from(shipmentLegs).where(eq(shipmentLegs.shipmentId, id));
    const carrier = leg!.commuterId === 'ali' ? ali : sara;
    expect(await code(S.recordHandover(h.db, carrier, id, step('shop-seal-0', 'commuter', '123456', '08:00'), at('08:00')))).toBe('wrong_state');
    await sealIt(id, 'shop-seal-0');
    const c = await shown(shop, id), wrong = c === '000000' ? '000001' : '000000';
    expect(await code(S.recordHandover(h.db, carrier, id, step('shop-seal-0', 'commuter', wrong, '08:00'), at('08:00')))).toBe('wrong_code');
    const first = step('shop-seal-0', 'commuter', c, '08:00');
    expect((await S.recordHandover(h.db, carrier, id, first, at('08:00'))).state).toBe('in_transit');
    expect((await S.recordHandover(h.db, carrier, id, first, at('08:01'))).state).toBe('in_transit'); // offline replay
    expect(await code(S.cancelShipment(h.db, shop, id))).toBe('wrong_state');
    const last = await recipientCode(id);
    expect(await code(S.recordHandover(h.db, carrier, id, step('shop-seal-0', 'recipient', last, '08:20', { cashReceived: 100 }), at('08:20')))).toBe('cash_mismatch');
    const done = await S.recordHandover(h.db, carrier, id, step('shop-seal-0', 'recipient', last, '08:20', { cashReceived: 60_000 }), at('08:20'));
    expect(done.state).toBe('delivered');
    expect(await balanceOf(h.db, accounts.commuterCash(carrier.commuterId!))).toBe(60_000);
  });
  it('settles once the cash arrives, and only finance can say so', async () => {
    expect(await code(S.depositCash(h.db, shop, [id], now))).toBe('forbidden');
    const [s] = await S.depositCash(h.db, finance, [id], now);
    await S.depositCash(h.db, finance, [id], now);
    expect(s!.state).toBe('settled');
    const p = s!.priceSnapshot;
    expect(await balanceOf(h.db, accounts.companyPayable('shop'))).toBe(-(60_000 - p.companyPrice));
    expect(await balanceOf(h.db, accounts.revenue)).toBe(-p.platformFee);
    const states = await h.db.select({ s: shipmentEvents.toState }).from(shipmentEvents).where(eq(shipmentEvents.shipmentId, id)).orderBy(shipmentEvents.at);
    expect(states.map((x) => x.s)).toEqual(['draft', 'confirmed', 'matching', 'matched', 'sealed', 'picked_up', 'in_transit', 'ready_for_handover', 'delivered', 'settled']);
  });
});

describe('relay through a staffed point', () => {
  it('runs custody for each leg and pays both people', async () => {
    await w.fund('shop', 100_000);
    const a = await w.commuter('omar', 1, 4, '10:00'), b = await w.commuter('nour', 4, 7, '13:00');
    const s = await start(1, 7, { cod: 0 }); const id = s.id;
    await accept(a, id);
    expect((await accept(b, id)).state).toBe('matched');
    await sealIt(id, 'shop-seal-1');
    await S.recordHandover(h.db, a, id, step('shop-seal-1', 'commuter', await shown(shop, id), '10:00'), at('10:00'));
    expect(await code(S.recordHandover(h.db, b, id, step('shop-seal-1', 'commuter', '111111', '10:05'), at('10:05')))).toBe('wrong_state');
    expect(await code(S.recordHandover(h.db, a, id, step('shop-seal-1', 'recipient', await recipientCode(id), '10:10'), at('10:10')))).toBe('wrong_state');
    expect((await S.recordHandover(h.db, p4, id, step('shop-seal-1', 'point', await shown(a, id), '10:20'), at('10:20'))).state).toBe('ready_for_handover');
    expect((await S.recordHandover(h.db, b, id, step('shop-seal-1', 'commuter', await shown(p4, id), '13:00'), at('13:00'))).state).toBe('in_transit');
    const done = await S.recordHandover(h.db, b, id, step('shop-seal-1', 'recipient', await recipientCode(id), '13:20'), at('13:20'));
    expect(done.state).toBe('settled');
    const [x, y, z] = await Promise.all([balanceOf(h.db, accounts.commuterPayable('omar')), balanceOf(h.db, accounts.commuterPayable('nour')), balanceOf(h.db, accounts.pointPayable('p4'))]);
    expect(x).toBeLessThan(0); expect(y).toBeLessThan(0); expect(z).toBe(-300);
    expect(-(x + y + z) + done.priceSnapshot.pointFee * 0 + done.priceSnapshot.platformFee).toBe(done.priceSnapshot.companyPrice);
  });
  it('lets the second carrier refuse for free after the first leg has moved', async () => {
    const a = await w.commuter('huda', 1, 4, '11:00'), b = await w.commuter('zein', 4, 7, '14:00'), c = await w.commuter('lina', 4, 7, '15:00');
    const s = await start(1, 7, { cod: 0, readyAt: iso(at('10:30')) }); const id = s.id;
    const second = (await offerFor(b, id)) ? b : c, spare = second === b ? c : b;
    await accept(a, id); await accept(second, id);
    await sealIt(id, 'shop-seal-2');
    await S.recordHandover(h.db, a, id, step('shop-seal-2', 'commuter', await shown(shop, id), '11:00'), at('11:00'));
    const [mine] = await h.db.select().from(matchOffers).where(and(eq(matchOffers.shipmentId, id), eq(matchOffers.commuterId, second.commuterId!)));
    await S.refuseOffer(h.db, second, mine!.id, now);
    expect(await S.getShipment(h.db, shop, id)).toMatchObject({ state: 'in_transit' });
    expect((await accept(spare, id)).state).toBe('in_transit');
  });
});

describe('when things go wrong', () => {
  it('returns a parcel nobody received and still pays the carrier', async () => {
    const a = await w.commuter('karim', 5, 6, '16:00');
    const id = (await start(5, 6)).id;
    await accept(a, id); await sealIt(id, 'shop-seal-3');
    await S.recordHandover(h.db, a, id, step('shop-seal-3', 'commuter', await shown(shop, id), '16:00'), at('16:00'));
    expect(await code(S.failHandover(h.db, p4, id, 'no_answer'))).toBe('not_holder');
    expect((await S.failHandover(h.db, a, id, 'no_answer')).state).toBe('handover_failed');
    await S.startReturn(h.db, shop, id);
    const back = await S.recordHandover(h.db, shop, id, step('shop-seal-3', 'company', await shown(a, id), '18:00'), at('18:00'));
    expect(back.state).toBe('returned');
    expect(await balanceOf(h.db, accounts.commuterPayable('karim'))).toBe(-back.priceSnapshot.commuterPayout);
    expect(await balanceOf(h.db, accounts.commuterCash('karim'))).toBe(0);
  });
  it('opens an incident on a broken seal and holds the money until support resolves it', async () => {
    const a = await w.commuter('dina', 6, 7, '17:00');
    const id = (await start(6, 7, { cod: 0 })).id;
    await accept(a, id); await sealIt(id, 'shop-seal-4');
    await S.recordHandover(h.db, a, id, step('shop-seal-4', 'commuter', await shown(shop, id), '17:00'), at('17:00'));
    const last = await recipientCode(id);
    expect(await code(S.recordHandover(h.db, a, id, step('shop-seal-4', 'recipient', last, '17:10', { sealIntact: false }), at('17:10')))).toBe('seal_broken');
    expect((await S.getShipment(h.db, shop, id)).state).toBe('incident');
    expect(await balanceOf(h.db, accounts.commuterPayable('dina'))).toBe(0);
    const { incidents } = await import('@/db/schema');
    const [i] = await h.db.select().from(incidents).where(eq(incidents.shipmentId, id));
    expect(await code(S.resolveIncident(h.db, shop, i!.id, 'x', 'continue', now))).toBe('forbidden');
    expect((await S.resolveIncident(h.db, support, i!.id, 'Seal label torn, contents checked', 'continue', now))!.state).toBe('in_transit');
    expect((await S.recordHandover(h.db, a, id, step('shop-seal-4', 'recipient', last, '17:30'), at('17:30'))).state).toBe('settled');
  });
});

describe('doors that stay closed', () => {
  it('hides one company from another, and trips from everyone', async () => {
    const [mine] = await h.db.select().from(shipments).where(eq(shipments.companyId, 'shop')).limit(1);
    expect(await code(S.getShipment(h.db, rival, mine!.id))).toBe('not_found');
    expect(await code(S.cancelShipment(h.db, rival, mine!.id))).toBe('not_found');
    expect(await code(S.createShipment(h.db, rival, 'shop', parcel(0, 3), undefined, now))).toBe('not_found');
    const stranger = await w.commuter('stranger', 8, 7, '08:00');
    expect(await code(S.getShipment(h.db, stranger, mine!.id))).toBe('not_found');
    const t = await S.track(h.db, mine!.code);
    expect(JSON.stringify(t)).not.toMatch(/Mona|phone|2010|ali|sara|commuter/i);
    expect(await h.db.select().from(identityDocuments)).toHaveLength(0);
  });
  it('refuses prohibited goods, unverified senders and bad phones', async () => {
    expect(await code(S.createShipment(h.db, shop, 'shop', parcel(0, 3, { category: 'medicine' }), undefined, now))).toBe('prohibited_item');
    expect(await code(S.createShipment(h.db, shop, 'shop', parcel(0, 3, { recipientPhone: '123456' }), undefined, now))).toBe('invalid');
    const fresh = await w.company('fresh');
    await h.db.update(companies).set({ status: 'pending' }).where(eq(companies.id, 'fresh'));
    const s = await S.createShipment(h.db, fresh, 'fresh', parcel(0, 3), undefined, now);
    expect(await code(S.confirmShipment(h.db, fresh, s.id, now))).toBe('not_verified');
  });
  it('creates once for one idempotency key, and marks test keys', async () => {
    await h.db.insert(apiKeys).values({ companyId: 'shop', name: 'k', prefix: 'bm_test', keyHash: sha256('raw-key'), testMode: true });
    const key = await loadKeyActor(h.db, 'raw-key');
    const [a, b] = await Promise.all([S.createShipment(h.db, key, 'shop', parcel(0, 3), 'order-1', now), S.createShipment(h.db, key, 'shop', parcel(0, 3), 'order-1', now)]);
    expect(a.id).toBe(b.id); expect(a.testMode).toBe(true);
    expect(await code(loadKeyActor(h.db, 'nope'))).toBe('unauthenticated');
  });
  it('limits guesses at a handover code', async () => {
    const [s] = await h.db.select().from(shipments).where(eq(shipments.companyId, 'shop')).limit(1);
    const tries = [];
    for (let i = 0; i < 14; i++) tries.push(await code(S.recordHandover(h.db, rival, s!.id, step('xxxx', 'recipient', '000000', '19:00'), at('19:00'))));
    expect(tries.at(-1)).toBe('too_many_requests');
  });
  it('leaves the whole ledger balanced', async () => {
    const [r] = await h.db.select({ t: sql<string>`sum(${ledgerEntries.amount})` }).from(ledgerEntries);
    expect(Number(r!.t)).toBe(0);
  });
});
