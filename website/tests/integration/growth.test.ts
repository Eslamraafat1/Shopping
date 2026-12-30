import { afterAll, beforeAll, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { commuters, companies, invoices, seals, shipmentLegs, shipments } from '@/db/schema';
import { accounts } from '@/engines/ledger';
import { loadUserActor, type UserActor } from '@/server/actor';
import * as G from '@/server/growth';
import { post } from '@/server/ledger';
import { createShipment } from '@/server/shipments';
import { testDb } from '../test-db';
import { buildWorld, now, parcel } from '../world';

let h: Awaited<ReturnType<typeof testDb>>, w: Awaited<ReturnType<typeof buildWorld>>, shop: UserActor, support: UserActor;
const code = async (p: Promise<unknown>): Promise<string> => { try { await p; return 'ok'; } catch (e) { return (e as { code?: string }).code ?? (e as Error).message; } };
beforeAll(async () => { h = await testDb(); w = await buildWorld(h.db); shop = await w.company('shop'); support = await w.staff('support'); });
afterAll(() => h.close());

it('estimates from the real matcher, and scales with its stated assumptions', async () => {
  const input = { fromPointId: 'p0', toPointId: 'p8', days: [0, 1, 2, 3, 4], departsAt: '08:00', detourLimitMin: 15, parcelsPerTrip: 1 };
  const one = await G.estimateTrip(h.db, input, now), two = await G.estimateTrip(h.db, { ...input, parcelsPerTrip: 2 }, now);
  expect(one).toMatchObject({ simulation: true, assumptions: { tripsPerMonth: 22, tripsWithParcelBp: 5000 } });
  expect(one.samples.length).toBeGreaterThan(0);
  expect(one.samples.every((s) => s.addedMinutes <= 15 && s.payout > 0)).toBe(true);
  expect(one.monthly).toBe(Math.round(one.typicalPayout * 22 * 0.5));
  expect(two.monthly).toBe(Math.round(one.typicalPayout * 2 * 22 * 0.5));
});
it('hands a draft over once', async () => {
  const { token } = await G.saveDraft(h.db, 'brand', { name: 'Noon', color: '#112233' }, now);
  expect(await G.readDraft(h.db, token, now)).toMatchObject({ data: { name: 'Noon' } });
  expect((await Promise.all([code(G.claimDraft(h.db, shop, token, now)), code(G.claimDraft(h.db, shop, token, now))])).sort()).toEqual(['not_found', 'ok']);
  const late = await G.saveDraft(h.db, 'brand', {}, now);
  expect(await code(G.readDraft(h.db, late.token, now + 8 * 86_400_000))).toBe('not_found');
});
it('starts a new company unverified and issues seals nobody else has', async () => {
  const c = await G.createCompany(h.db, shop, { kind: 'carrier', name: 'Fast' });
  expect((await h.db.select().from(companies).where(eq(companies.id, c.id)))[0]!.status).toBe('pending');
  expect(await code(G.issueSeals(h.db, shop, c.id, 5))).toBe('forbidden');
  await Promise.all([G.issueSeals(h.db, support, c.id, 5), G.issueSeals(h.db, support, 'shop', 5)]);
  const issued = (await h.db.select().from(seals)).filter((s) => s.number.startsWith('BM-'));
  expect(new Set(issued.map((s) => s.number)).size).toBe(10);
  const me = await loadUserActor(h.db, shop.userId);
  expect(await G.availableSeals(h.db, me, c.id)).toMatchObject({ remaining: 5 });
});
it('rates only finished parcels, and only by people in them', async () => {
  const rider = await w.commuter('rider', 0, 3, '08:00'), other = await w.commuter('other', 5, 6, '08:00');
  const s = await createShipment(h.db, shop, 'shop', parcel(0, 3), undefined, now);
  await h.db.insert(shipmentLegs).values({ shipmentId: s.id, companyId: 'shop', position: 0, fromPointId: 'p0', toPointId: 'p3', commuterId: 'rider', status: 'done', payout: 1 });
  expect(await code(G.rate(h.db, rider, s.id, 5))).toBe('wrong_state');
  await h.db.update(shipments).set({ state: 'settled', deliveredAt: new Date(now) }).where(eq(shipments.id, s.id));
  expect(await code(G.rate(h.db, other, s.id, 1))).toBe('not_found');
  expect(await code(G.rate(h.db, rider, s.id, 5))).toBe('ok');
  const d = await G.openDispute(h.db, rider, s.id, 'The pay looks wrong');
  expect(await G.answerDispute(h.db, support, d.id, 'Corrected in the ledger')).toMatchObject({ status: 'closed' });
  expect(await G.refreshReliability(h.db)).toBe(1);
  expect((await h.db.select().from(commuters).where(eq(commuters.id, 'rider')))[0]!.reliabilityBp).toBe(8182);
});
it('invoices a month once, from the ledger', async () => {
  const [s] = await h.db.select().from(shipments).limit(1);
  await h.db.transaction((tx) => post(tx, { key: `settle:${s!.id}`, kind: 'shipment_settled', currency: 'EGP', lines: [{ account: accounts.companyPayable('shop'), amount: 4200 }, { account: accounts.revenue, amount: -4200 }] }, s!.id));
  // The 5th of next month in Cairo. Adding 32 days skips a whole month when today is the 31st.
  const [year, month] = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }).split('-').map(Number), nextMonth = Date.UTC(year!, month!, 5);
  expect(await G.invoiceMonth(h.db, nextMonth)).toBe(1);
  expect(await G.invoiceMonth(h.db, nextMonth)).toBe(0);
  expect((await h.db.select().from(invoices))[0]).toMatchObject({ total: 4200, status: 'paid' });
});
