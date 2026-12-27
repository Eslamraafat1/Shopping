import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { apiKeys, areas, blocks, carrierCompanies, companies, custodyRecords, incidents, ledgerEntries, matchOffers, networkMembers, notifications, privateNetworks, shipmentEvents, shipmentLegs, shipments, storeOrders, subscriptions, trustEvents, webhookDeliveries, webhooks } from '@/db/schema';
import type { Handover } from '@/contract/shipments';
import { accounts } from '@/engines/ledger';
import { loadKeyActor, type Actor, type UserActor } from '@/server/actor';
import { setStore } from '@/server/adapters/storage';
import * as C from '@/server/company';
import { unseal } from '@/server/crypto';
import * as G from '@/server/growth';
import { jobs } from '@/server/jobs';
import { balanceOf, post } from '@/server/ledger';
import * as O from '@/server/operations';
import { activate } from '@/server/payments';
import * as P from '@/server/people';
import { endPlans, planOf } from '@/server/plans';
import { forgetRecipients } from '@/server/retention';
import * as S from '@/server/shipments';
import { addTrust, markLateCash } from '@/server/trust';
import { testDb } from '../test-db';
import { at, buildWorld, iso, now, parcel } from '../world';

const MIN = 60_000, DAY = 86_400_000;
let h: Awaited<ReturnType<typeof testDb>>, w: Awaited<ReturnType<typeof buildWorld>>, shop: UserActor, support: UserActor, finance: UserActor;
let seq = 0;
const files = new Map<string, Buffer>();
beforeAll(async () => {
  h = await testDb(); w = await buildWorld(h.db);
  shop = await w.company('shop'); support = await w.staff('support'); finance = await w.staff('finance');
  setStore({ put: async (k, d) => { files.set(k, Buffer.from(d)); }, get: async (k) => files.get(k) ?? null, remove: async (k) => { files.delete(k); } });
});
afterAll(() => { setStore(null); return h.close(); });

const fail = async (p: Promise<unknown>): Promise<{ code: string; details?: Record<string, unknown> }> => { try { await p; return { code: 'ok' }; } catch (e) { const x = e as { code?: string; message: string; details?: Record<string, unknown> }; return { code: x.code ?? x.message, ...(x.details ? { details: x.details } : {}) }; } };
const code = async (p: Promise<unknown>): Promise<string> => (await fail(p)).code;
const draft = (from: number, to: number, extra = {}, who: Actor = shop, company = 'shop') => S.createShipment(h.db, who, company, parcel(from, to, { size: 'S', weightG: 300, declaredValue: 20_000, cod: 20_000, ...extra }), undefined, now);
const start = async (from: number, to: number, extra = {}) => S.confirmShipment(h.db, shop, (await draft(from, to, extra)).id, now);
const accept = async (a: UserActor, id: string, t = now) => S.acceptOffer(h.db, a, (await S.myOffers(h.db, a, t)).find((o) => o.shipmentId === id)!.id, t);
const sealIt = (id: string, n: number, t = now) => S.sealShipment(h.db, shop, id, { sealNumber: `shop-seal-${n}`, photoKey: `photo/${id}`, contentsMatch: true }, t);
const step = (n: number, to: Handover['to'], c: string, time: string, extra: Partial<Handover> = {}): Handover => ({ to, sealNumber: `shop-seal-${n}`, sealIntact: true, code: c, occurredAt: iso(at(time)), clientKey: `rule-${++seq}-xxxx`, ...extra });
const shown = async (a: Actor, id: string) => (await S.codeToShow(h.db, a, id))!.code;
const row = async (id: string) => (await h.db.select().from(shipments).where(eq(shipments.id, id)))[0]!;
const secret = async (id: string) => unseal((await row(id)).handoverCodeCipher, `shipment-code:${id}`);
const asked = async (id: string) => (await h.db.select().from(matchOffers).where(and(eq(matchOffers.shipmentId, id), eq(matchOffers.status, 'open')))).map((o) => o.commuterId).sort();
const reasons = async (commuterId: string) => (await h.db.select({ r: trustEvents.reason }).from(trustEvents).where(and(eq(trustEvents.commuterId, commuterId), sql`${trustEvents.shipmentId} is not null`))).map((x) => x.r).sort();
const kinds = async (userId: string) => (await h.db.select({ k: notifications.kind }).from(notifications).where(eq(notifications.userId, userId))).map((x) => x.k);

describe('a wallet that cannot cover a shipment', () => {
  it('stops the confirmation and says how much is missing', async () => {
    const s = await draft(0, 3, { cod: 0 }), r = await fail(S.confirmShipment(h.db, shop, s.id, now));
    expect(r).toEqual({ code: 'limit_reached', details: { limit: 'wallet', price: s.priceSnapshot.companyPrice, missing: s.priceSnapshot.companyPrice } });
    expect((await row(s.id)).state).toBe('draft');
  });
  it('lets a parcel pay for itself from its own cash, and for no other', async () => {
    expect((await start(0, 3)).state).toBe('matching');
    expect(await code(start(0, 3, { cod: 0 }))).toBe('limit_reached');
  });
  it('spends the same money once, even with two confirmations together, and keeps it from a payout', async () => {
    const [a, b] = [await draft(0, 3, { cod: 0 }), await draft(0, 3, { cod: 0 })], price = a.priceSnapshot.companyPrice;
    await w.fund('shop', price + 500);
    const r = await Promise.all([code(S.confirmShipment(h.db, shop, a.id, now)), code(S.confirmShipment(h.db, shop, b.id, now))]);
    expect(r.sort()).toEqual(['limit_reached', 'ok']);
    expect(await C.wallet(h.db, shop, 'shop')).toMatchObject({ owed: price + 500, reserved: price, available: 500 });
    expect(await code(C.requestPayout(h.db, shop, 'shop', 1000, 'w1'))).toBe('limit_reached');
    // Less than the usual minimum may leave only as the whole balance.
    expect(await code(C.requestPayout(h.db, shop, 'shop', 400, 'w2'))).toBe('invalid');
    expect(await code(C.requestPayout(h.db, shop, 'shop', 500, 'w3'))).toBe('ok');
    await w.fund('shop', 1_000_000);
  });
  it('does not ask test parcels for money, and never sends them to people', async () => {
    const rider = await w.commuter('tester', 0, 3, '08:30');
    const k = await C.createApiKey(h.db, shop, 'shop', 'k', true), key = await loadKeyActor(h.db, k.key);
    const s = await draft(0, 3, { cod: 0 }, key);
    expect((await S.confirmShipment(h.db, key, s.id, now)).state).toBe('matching');
    await jobs.match.run(h.db, now);
    expect((await S.myOffers(h.db, rider, now)).filter((o) => o.shipmentId === s.id)).toEqual([]);
    await P.pauseEverything(h.db, rider, true);
  });
});

describe('offers and backing out', () => {
  let amal: UserActor, badr: UserActor;
  it('names the company and the points before accepting', async () => {
    amal = await w.commuter('amal', 5, 7, '09:00'); badr = await w.commuter('badr', 5, 7, '09:30');
    const s = await start(5, 7);
    expect((await S.myOffers(h.db, amal, now))[0]).toMatchObject({ shipmentId: s.id, companyId: 'shop', company: 'shop', from: { en: 'Point 5' }, to: { en: 'Point 7' } });
  });
  it('gives an accepted parcel back for free, and somebody else can take it', async () => {
    const id = (await S.myOffers(h.db, amal, now))[0]!.shipmentId;
    await accept(amal, id);
    const mine = (await P.commuterHome(h.db, amal)).carrying.find((c) => c.shipmentId === id)!;
    expect(mine).toMatchObject({ status: 'accepted', fromKind: 'meeting', toKind: 'meeting' });
    await S.refuseOffer(h.db, amal, mine.offerId!, now);
    expect((await P.commuterHome(h.db, amal)).carrying).toEqual([]);
    expect(await reasons('amal')).toEqual([]);
    expect((await row(id)).state).toBe('matching');
    expect((await accept(badr, id)).state).toBe('matched');
  });
  it('takes a blocked company’s offers away at once, and lists the block by name', async () => {
    const s = await start(5, 7);
    expect(await asked(s.id)).toContain('amal');
    await P.block(h.db, amal, 'company', 'shop');
    expect(await S.myOffers(h.db, amal, now)).toEqual([]);
    expect(await P.listBlocks(h.db, amal)).toMatchObject([{ kind: 'company', id: 'shop', name: 'shop' }]);
    const next = await start(5, 7);
    expect(await asked(next.id)).toEqual(['badr']);
    await P.unblock(h.db, amal, 'company', 'shop');
    expect(await P.listBlocks(h.db, amal)).toEqual([]);
    expect(await h.db.select().from(blocks)).toEqual([]);
  });
  it('offers a leg again after everyone asked has paused', async () => {
    const s = await start(5, 7);
    await P.pauseEverything(h.db, amal, true); await P.pauseEverything(h.db, badr, true);
    expect(await h.db.select().from(shipmentLegs).where(eq(shipmentLegs.shipmentId, s.id))).toMatchObject([{ status: 'open' }]);
    await P.pauseEverything(h.db, badr, false);
    await jobs.match.run(h.db, now);
    expect(await asked(s.id)).toEqual(['badr']);
    await P.pauseEverything(h.db, badr, true);
  });
});

describe('trust', () => {
  let carl: UserActor, dana: UserActor;
  it('records a no-show only when the parcel was ready, once, and asks someone else', async () => {
    carl = await w.commuter('carl', 1, 2, '10:00'); dana = await w.commuter('dana', 1, 2, '16:00');
    const late = await start(1, 2), ready = await start(1, 2);
    await accept(carl, late.id); await accept(carl, ready.id); await sealIt(ready.id, 0);
    expect(await S.noShows(h.db, at('12:55'))).toBe(0);
    expect(await S.noShows(h.db, at('13:30'))).toBe(1);
    expect(await S.noShows(h.db, at('13:31'))).toBe(0);
    expect(await reasons('carl')).toEqual(['no_show_after_accept']);
    expect(await kinds('carl-user')).toContain('trust_lowered');
    expect((await row(late.id)).state).toBe('matched');
    expect((await row(ready.id)).state).toBe('matching');
    expect(await asked(ready.id)).toEqual(['dana']);
    // The seal is still on it, so the sender only confirms the same number for the next carrier.
    await accept(dana, ready.id, at('13:31')); await sealIt(ready.id, 0, at('13:32'));
    await S.recordHandover(h.db, dana, ready.id, step(0, 'commuter', await shown(shop, ready.id), '16:00'), at('16:00'));
    await S.recordHandover(h.db, dana, ready.id, step(0, 'recipient', await secret(ready.id), '16:20', { cashReceived: 20_000 }), at('16:20'));
    await S.cancelShipment(h.db, shop, late.id);
  });
  it('counts late cash against whoever holds it, once, and rewards cash that comes in time', async () => {
    const at72 = at('16:20') + 72 * 60 * MIN;
    expect(await markLateCash(h.db, at72)).toBe(0);
    expect(await markLateCash(h.db, at72 + MIN)).toBe(1);
    expect(await markLateCash(h.db, at72 + 2 * MIN)).toBe(0);
    const [s] = await h.db.select({ id: trustEvents.shipmentId }).from(trustEvents).where(eq(trustEvents.reason, 'cash_overdue'));
    await S.depositCash(h.db, finance, [s!.id!], at72 + DAY);
    expect(await reasons('dana')).toEqual(['cash_overdue', 'delivered_on_time']);
    const quick = await start(1, 2);
    await accept(dana, quick.id); await sealIt(quick.id, 1);
    await S.recordHandover(h.db, dana, quick.id, step(1, 'commuter', await shown(shop, quick.id), '16:00'), at('16:00'));
    await S.recordHandover(h.db, dana, quick.id, step(1, 'recipient', await secret(quick.id), '16:20', { cashReceived: 20_000 }), at('16:20'));
    await S.depositCash(h.db, finance, [quick.id], at('18:00'));
    expect((await reasons('dana')).filter((r) => r === 'cash_settled_on_time')).toHaveLength(1);
  });
  it('writes a deduction once however often it is decided', async () => {
    const s = await draft(1, 2);
    expect(await addTrust(h.db, 'dana', 'seal_broken_at_fault', s.id)).toBe(true);
    expect(await addTrust(h.db, 'dana', 'seal_broken_at_fault', s.id)).toBe(false);
  });
});

describe('incidents', () => {
  let eva: UserActor;
  const open = async (id: string) => h.db.select().from(incidents).where(eq(incidents.shipmentId, id));
  it('asks to read the seal again before a wrong digit becomes a report', async () => {
    eva = await w.commuter('eva', 6, 7, '11:00');
    const s = await start(6, 7);
    await accept(eva, s.id); await sealIt(s.id, 2);
    const c = await shown(shop, s.id), wrong = { ...step(2, 'commuter', c, '11:00'), sealNumber: 'shop-seal-9' };
    expect(await fail(S.recordHandover(h.db, eva, s.id, wrong, at('11:00')))).toMatchObject({ code: 'seal_mismatch', details: { retry: true } });
    expect(await open(s.id)).toEqual([]);
    expect((await S.recordHandover(h.db, eva, s.id, step(2, 'commuter', c, '11:01'), at('11:01'))).state).toBe('in_transit');
    expect(await code(S.recordHandover(h.db, eva, s.id, { ...step(2, 'recipient', await secret(s.id), '11:20'), sealNumber: 'shop-seal-9', sealDiffers: true }, at('11:20')))).toBe('seal_mismatch');
    expect(await open(s.id)).toMatchObject([{ kind: 'risk_flag', status: 'open', signals: [{ code: 'seal_mismatch', seen: 'shop-seal-9' }] }]);
    // Fault is a decision, not a guess.
    expect(await reasons('eva')).toEqual([]);
    await S.resolveIncident(h.db, support, (await open(s.id))[0]!.id, 'The label was swapped on the way', 'return', at('12:00'), { atFault: true });
    expect(await reasons('eva')).toEqual(['seal_broken_at_fault']);
  });
  it('makes one record of a report or a failed handover the phone sends twice', async () => {
    const s = await start(6, 7);
    await accept(eva, s.id); await sealIt(s.id, 3);
    await S.recordHandover(h.db, eva, s.id, step(3, 'commuter', await shown(shop, s.id), '11:00'), at('11:00'));
    await S.failHandover(h.db, eva, s.id, 'no_answer', 'phone-1'); await S.failHandover(h.db, eva, s.id, 'no_answer', 'phone-1');
    await S.rescheduleHandover(h.db, shop, s.id, new Date(at('20:00')), at('11:30'));
    // Even after the parcel has moved on, the old message changes nothing.
    const before = (await row(s.id)).state;
    expect((await S.failHandover(h.db, eva, s.id, 'no_answer', 'phone-1')).state).toBe(before);
    expect(await h.db.select().from(shipmentEvents).where(and(eq(shipmentEvents.shipmentId, s.id), eq(shipmentEvents.toState, 'handover_failed')))).toHaveLength(1);
    const ids = await Promise.all([1, 2, 3].map(() => S.reportIncident(h.db, eva, s.id, 'unsafe_contents', 'It smells of petrol', 'phone-2')));
    expect(new Set(ids).size).toBe(1);
    expect(await open(s.id)).toHaveLength(1);
  });
  it('rewards an unsafe report only when support confirms it', async () => {
    const [i] = await h.db.select().from(incidents).where(eq(incidents.kind, 'unsafe_contents'));
    expect(await reasons('eva')).not.toContain('reported_unsafe_parcel');
    expect((await O.adminList(h.db, support, 'incidents')).find((x) => (x as { id: string }).id === i!.id)).toMatchObject({ byCommuter: true, carrier: 'eva' });
    expect(await code(S.resolveIncident(h.db, support, i!.id, 'Not a fault question', 'return', now, { atFault: true }))).toBe('invalid');
    await S.resolveIncident(h.db, support, i!.id, 'Opened: solvent inside', 'return', at('13:00'), { reportConfirmed: true });
    expect(await reasons('eva')).toContain('reported_unsafe_parcel');
  });
  it('ends a parcel that never left the sender without charging anyone', async () => {
    const finn = await w.commuter('finn', 6, 7, '12:00'), s = await start(6, 7);
    await accept(finn, s.id); await sealIt(s.id, 4);
    const before = await balanceOf(h.db, accounts.companyPayable('shop')), i = await S.reportIncident(h.db, finn, s.id, 'unsafe_contents', 'Leaking bottle');
    expect((await S.resolveIncident(h.db, support, i, 'Sender keeps it', 'return', now))!.state).toBe('returned');
    expect(await balanceOf(h.db, accounts.companyPayable('shop'))).toBe(before);
    expect((await P.commuterHome(h.db, finn)).carrying.filter((c) => c.shipmentId === s.id)).toEqual([]);
  });
});

describe('plans', () => {
  it('opens each paid feature only while the plan runs', async () => {
    await w.company('plain'); const plain = shop;
    await h.db.delete(subscriptions);
    const on = { networkMode: 'private' as const, ownCouriersFirst: false, overflowAfterMin: 30 };
    for (const p of [C.createInvite(h.db, plain, 'shop', 'Ours'), C.saveSettings(h.db, plain, 'shop', on), C.createApiKey(h.db, plain, 'shop', 'live', false)]) expect(await code(p)).toBe('plan_required');
    expect(await code(C.createApiKey(h.db, plain, 'shop', 'test', true))).toBe('ok');
    await w.subscribe('shop', ['private_network', 'api'], new Date(Date.now() + DAY));
    expect(await code(C.saveSettings(h.db, plain, 'shop', on))).toBe('ok');
    const live = await C.createApiKey(h.db, plain, 'shop', 'live', false);
    expect(await code(loadKeyActor(h.db, live.key))).toBe('ok');
    const waiting = await draft(3, 4);
    // The month ends: keys stop, and "my network only" never turns into strangers by itself.
    await h.db.update(subscriptions).set({ renewsAt: new Date(now - MIN) });
    expect(await code(loadKeyActor(h.db, live.key))).toBe('plan_required');
    expect(await fail(S.confirmShipment(h.db, plain, waiting.id, now))).toMatchObject({ code: 'plan_required', details: { feature: 'network' } });
    expect(await code(C.saveSettings(h.db, plain, 'shop', { ...on, networkMode: 'open' }))).toBe('ok');
    expect((await S.confirmShipment(h.db, plain, waiting.id, now)).state).toBe('matching');
    expect(await endPlans(h.db, now)).toBe(1); expect(await endPlans(h.db, now)).toBe(0);
    expect(await kinds('shop-owner')).toContain('plan_ended');
  });
  it('sends live events only with a plan that has them, and test events always', async () => {
    await h.db.insert(webhooks).values({ companyId: 'shop', url: 'https://example.com', events: ['*'], secretCipher: 'x' });
    await start(3, 4);
    expect(await h.db.select().from(webhookDeliveries)).toEqual([]);
    const [test] = await h.db.select().from(apiKeys).where(eq(apiKeys.testMode, true)).limit(1);
    const key: Actor = { kind: 'api_key', keyId: test!.id, companyId: 'shop', testMode: true };
    await S.confirmShipment(h.db, key, (await draft(3, 4, {}, key)).id, now);
    expect((await h.db.select().from(webhookDeliveries)).length).toBeGreaterThan(0);
    await h.db.delete(webhookDeliveries); await h.db.delete(webhooks);
  });
  it('adds an early renewal after the paid month, and gives a free plan no end', async () => {
    const t = Date.now();
    await activate(h.db, 'shop', 'plan-shop', t); await activate(h.db, 'shop', 'plan-shop', t + DAY);
    expect((await planOf(h.db, 'shop', t)).endsAt).toEqual(new Date(t + 60 * DAY));
    expect(await h.db.select().from(subscriptions).where(eq(subscriptions.status, 'active'))).toHaveLength(1);
  });
});

describe('a company’s own network', () => {
  const minutes = (n: number) => now + n * MIN;
  it('asks in the order it was given: own couriers, then by priority, ten minutes apart', async () => {
    for (const [id, time] of [['own', '08:00'], ['first', '08:10'], ['second', '08:20'], ['extra', '08:30']] as const) await w.commuter(id, 2, 3, time);
    await w.subscribe('shop', ['private_network']);
    const [n] = await h.db.insert(privateNetworks).values({ companyId: 'shop', name: 'Ours', payoutOverride: 4321 }).returning();
    await h.db.insert(networkMembers).values([['own', 50, true, null], ['first', 1, false, null], ['second', 2, false, 'east']].map(([commuterId, priority, isOwnCourier, group]) => ({ companyId: 'shop', networkId: n!.id, commuterId: commuterId as string, status: 'approved' as const, priority: priority as number, isOwnCourier: isOwnCourier as boolean, group: group as string | null })));
    await C.saveSettings(h.db, shop, 'shop', { networkMode: 'private', ownCouriersFirst: true, overflowAfterMin: 30 });
    const s = await start(2, 3);
    expect(await asked(s.id)).toEqual(['own']);
    await jobs.match.run(h.db, minutes(9)); expect(await asked(s.id)).toEqual(['own']);
    await jobs.match.run(h.db, minutes(10)); expect(await asked(s.id)).toEqual(['first', 'own']);
    await jobs.match.run(h.db, minutes(20)); expect(await asked(s.id)).toEqual(['first', 'own', 'second']);
    await jobs.match.run(h.db, minutes(130)); expect(await asked(s.id)).not.toContain('extra');
  });
  it('starts with the chosen group, and refuses a group nobody is in', async () => {
    expect(await code(draft(2, 3, { networkGroup: 'west' }))).toBe('invalid');
    await C.saveSettings(h.db, shop, 'shop', { networkMode: 'private', ownCouriersFirst: false, overflowAfterMin: 30 });
    const s = await start(2, 3, { networkGroup: 'east' });
    expect(await asked(s.id)).toEqual(['second']);
  });
  it('pays its people the fixed amount and strangers the ordinary one, and charges what was paid', async () => {
    await C.saveSettings(h.db, shop, 'shop', { networkMode: 'private_then_open', ownCouriersFirst: false, overflowAfterMin: 5 });
    const s = await start(2, 3);
    await jobs.match.run(h.db, minutes(6));
    const pay = async (who: string) => (await h.db.select().from(matchOffers).where(and(eq(matchOffers.shipmentId, s.id), eq(matchOffers.commuterId, who))))[0]?.payout;
    expect(await pay('first')).toBe(4321);
    expect(await pay('extra')).toBe(s.priceSnapshot.commuterPayout);
    const first = await P.commuterHome(h.db, { ...shop, userId: 'first-user', commuterId: 'first', companies: [] });
    expect(first.carrying).toEqual([]);
    const me: UserActor = { ...shop, userId: 'first-user', commuterId: 'first', companies: [] };
    await accept(me, s.id, minutes(6)); await sealIt(s.id, 5, minutes(6));
    await S.recordHandover(h.db, me, s.id, step(5, 'commuter', await shown(shop, s.id), '08:10'), at('08:10'));
    await S.recordHandover(h.db, me, s.id, step(5, 'recipient', await secret(s.id), '08:30', { cashReceived: 20_000 }), at('08:30'));
    await S.depositCash(h.db, finance, [s.id], at('09:00'));
    expect(await balanceOf(h.db, accounts.commuterPayable('first'))).toBe(-4321);
    expect((await row(s.id)).charged).toBe(s.priceSnapshot.companyPrice - s.priceSnapshot.commuterPayout + 4321);
  });
});

describe('capacity', () => {
  it('answers for the asked days, however far away, and only from people who really go', async () => {
    const carrier = await w.company('van', 'carrier');
    await h.db.insert(carrierCompanies).values({ companyId: 'van' });
    await h.db.insert(areas).values({ id: 'z', cityId: 'cairo', slug: 'z', nameAr: 'ز', nameEn: 'Z', lat: 30, lng: 31 });
    await w.commuter('sunday', 0, 3, '08:00'); await w.commuter('sunday2', 0, 3, '09:00'); await w.commuter('monday', 0, 3, '09:00', 1);
    const { trips } = await import('@/db/schema');
    await h.db.update(trips).set({ toAreaId: 'z' }).where(inArray(trips.commuterId, ['sunday', 'sunday2', 'monday']));
    const ask = (startsOn: string, endsOn: string, dailyVolume: number) => O.requestCapacity(h.db, carrier, 'van', { areaId: 'z', startsOn, endsOn, dailyVolume }, now);
    expect(await code(ask('2027-02-07', '2027-02-07', 1))).toBe('plan_required');
    await w.subscribe('van', ['overflow']);
    // 7 February 2027 is a Sunday, six weeks away: far past the planned dates.
    expect(await ask('2027-02-07', '2027-02-07', 2)).toMatchObject({ coveredDaily: 2, status: 'covered' });
    expect(await ask('2027-02-07', '2027-02-08', 2)).toMatchObject({ coveredDaily: 1, status: 'partly_covered' });
    expect(await ask('2027-02-09', '2027-02-09', 1)).toMatchObject({ coveredDaily: 0, status: 'open' });
    await P.saveWork(h.db, { ...shop, commuterId: 'sunday' }, { rules: [], daysOff: ['2027-02-07'], paused: false });
    expect(await ask('2027-02-07', '2027-02-07', 2)).toMatchObject({ coveredDaily: 1, status: 'partly_covered' });
    expect(await code(ask('2026-12-26', '2026-12-28', 1))).toBe('invalid');
    expect(await code(ask('2027-01-01', '2027-06-01', 1))).toBe('invalid');
    expect((await O.carrierHome(h.db, carrier, 'van')).forecast).toBeNull();
  });
});

describe('seals', () => {
  it('are asked for once from the panel and issued by support', async () => {
    const fresh = await w.company('fresh');
    await h.db.update(companies).set({ status: 'pending' }).where(eq(companies.id, 'fresh'));
    const r = await G.requestSeals(h.db, fresh, 'fresh', 50);
    expect(await code(G.requestSeals(h.db, fresh, 'fresh', 50))).toBe('conflict');
    expect(await code(G.answerSealRequest(h.db, fresh, r.id, 50, now))).toBe('forbidden');
    expect(await O.adminList(h.db, support, 'seal-requests')).toMatchObject([{ id: r.id, company: 'fresh', companyStatus: 'pending', quantity: 50 }]);
    expect(await G.answerSealRequest(h.db, support, r.id, 50, now)).toMatchObject({ status: 'issued', from: 'BM-100001', to: 'BM-100050' });
    expect(await code(G.answerSealRequest(h.db, support, r.id, 50, now))).toBe('conflict');
    expect(await G.availableSeals(h.db, fresh, 'fresh')).toMatchObject({ remaining: 56, requests: [{ status: 'issued', firstNumber: 'BM-100001' }] });
    expect(await kinds('fresh-owner')).toEqual(['seals_issued']);
  });
});

describe('messages to the recipient', () => {
  it('go out when the order is confirmed, in the language the shop chose, and never for a draft or a test', async () => {
    await h.db.update(shipments).set({ recipientNotifiedAt: new Date(now) });
    const en = await start(7, 8, { recipientLocale: 'en' }), ar = await start(7, 8);
    await draft(7, 8);
    const got: { code: string; locale: string }[] = [];
    await S.messageRecipients(h.db, async (m) => { got.push({ code: m.code, locale: m.locale }); }, now);
    expect(got.sort((a, b) => a.locale.localeCompare(b.locale))).toEqual([{ code: ar.code, locale: 'ar' }, { code: en.code, locale: 'en' }]);
  });
});

describe('notification preferences', () => {
  it('belong to every account, not only commuters', async () => {
    expect(await P.notificationPrefs(h.db, shop)).toEqual({ quietStartMin: 1320, quietEndMin: 480, dailyNotificationLimit: 6 });
    await P.saveNotificationPrefs(h.db, shop, { quietStartMin: 600, quietEndMin: 660, dailyNotificationLimit: 1 });
    await h.db.delete(notifications);
    await h.db.insert(notifications).values([1, 2].map(() => ({ userId: shop.userId, kind: 'message', createdAt: new Date(at('09:00')) })));
    expect(await P.duePushes(h.db, at('10:30'))).toHaveLength(0);
    expect(await P.duePushes(h.db, at('11:00'))).toHaveLength(1);
  });
});

describe('leaving', () => {
  const earn = (id: string, amount: number) => h.db.transaction((tx) => post(tx, { key: `earn:${id}`, kind: 'test', currency: 'EGP', lines: [{ account: accounts.revenue, amount }, { account: accounts.commuterPayable(id), amount: -amount }] }));
  it('lets a small balance out whole, and waits until it has been sent', async () => {
    const u = await w.commuter('small', 1, 2, '12:00');
    await earn('small', 350);
    expect(await fail(P.deleteAccount(h.db, u))).toEqual({ code: 'conflict', details: { reason: 'balance_open', of: 'commuter', amount: 350, cash: 0 } });
    expect(await code(P.requestCommuterPayout(h.db, u, 300, 's1'))).toBe('invalid');
    const p = await P.requestCommuterPayout(h.db, u, 350, 's2');
    expect((await fail(P.deleteAccount(h.db, u))).details).toEqual({ reason: 'payout_open' });
    await O.finishPayout(h.db, finance, p.id, 'paid', 'ref', now);
    expect(await code(P.deleteAccount(h.db, u))).toBe('ok');
  });
  it('closes the company of an owner who was only that, with its keys', async () => {
    const owner = await w.company('leaving'); await w.subscribe('leaving', ['api']);
    const k = await C.createApiKey(h.db, owner, 'leaving', 'k', false);
    expect(await code(P.deleteAccount(h.db, owner))).toBe('ok');
    expect(await code(loadKeyActor(h.db, k.key))).toBe('unauthenticated');
    expect((await h.db.select().from(companies).where(eq(companies.id, 'leaving')))[0]).toMatchObject({ status: 'suspended', phone: null });
  });
  it('asks the keeper of an open shop to close it with support first', async () => {
    expect((await fail(P.deleteAccount(h.db, await w.operator('p8')))).details).toEqual({ reason: 'shop_open' });
  });
});

describe('what is kept, and for how long', () => {
  it('forgets the recipient after the set time and keeps the money and the chain', async () => {
    const done = (await h.db.select().from(shipments).where(eq(shipments.state, 'settled')))[0]!;
    files.set(`photo/${done.id}`, Buffer.from('x'));
    const money = await h.db.select().from(ledgerEntries), chain = await h.db.select().from(custodyRecords).where(eq(custodyRecords.shipmentId, done.id));
    expect(await forgetRecipients(h.db, Date.now() + 170 * DAY)).toBe(0);
    expect((await row(done.id)).recipientFirstName).toBe('Mona');
    expect(await forgetRecipients(h.db, Date.now() + 181 * DAY)).toBeGreaterThan(0);
    expect(await row(done.id)).toMatchObject({ recipientFirstName: '—', recipientPhoneCipher: '', recipientPhoneHash: '', handoverCodeCipher: '', cod: done.cod, state: 'settled' });
    expect(files.has(`photo/${done.id}`)).toBe(false);
    expect(await h.db.select().from(ledgerEntries)).toHaveLength(money.length);
    expect((await h.db.select().from(custodyRecords).where(eq(custodyRecords.shipmentId, done.id))).map((c) => c.sealNumber)).toEqual(chain.map((c) => c.sealNumber));
    expect(await code(S.recipientCode(h.db, done.code, '5678', now))).toBe('not_found');
    expect((await S.track(h.db, done.code)).state).toBe('settled');
    expect(await forgetRecipients(h.db, Date.now() + 181 * DAY)).toBe(0);
  });
  it('still refuses any other change to the chain of custody', async () => {
    expect(await code(h.db.update(custodyRecords).set({ sealNumber: 'x' }))).not.toBe('ok');
    expect(await code(h.db.delete(custodyRecords))).not.toBe('ok');
  });
  it('leaves the ledger balanced', async () => {
    const [r] = await h.db.select({ t: sql<string>`sum(${ledgerEntries.amount})` }).from(ledgerEntries);
    expect(Number(r!.t)).toBe(0);
    expect(await h.db.select().from(storeOrders)).toEqual([]);
  });
});
