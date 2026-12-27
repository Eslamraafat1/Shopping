import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { eq, sql } from 'drizzle-orm';
import { auditLogs, commuters, identityDocuments, incidents, ledgerEntries, matchOffers, notifications, shipments, tripInstances, trips, trustEvents, users } from '@/db/schema';
import { accounts } from '@/engines/ledger';
import { defaultPricing } from '@/engines/pricing';
import { loadUserActor, type UserActor } from '@/server/actor';
import { setStore } from '@/server/adapters/storage';
import * as C from '@/server/company';
import { balanceOf, post } from '@/server/ledger';
import * as O from '@/server/operations';
import * as P from '@/server/people';
import * as S from '@/server/shipments';
import { testDb } from '../test-db';
import { at, buildWorld, now, parcel } from '../world';

let h: Awaited<ReturnType<typeof testDb>>, w: Awaited<ReturnType<typeof buildWorld>>;
let shop: UserActor, admin: UserActor, finance: UserActor, support: UserActor;
const files = new Map<string, Buffer>();
const code = async (p: Promise<unknown>): Promise<string> => { try { await p; return 'ok'; } catch (e) { return (e as { code?: string }).code ?? (e as Error).message; } };
const person = async (id: string): Promise<UserActor> => { await h.db.insert(users).values({ id, name: id, email: `${id}@example.test` }); return loadUserActor(h.db, id); };
beforeAll(async () => {
  h = await testDb(); w = await buildWorld(h.db);
  shop = await w.company('shop'); admin = await w.staff('admin'); finance = await w.staff('finance'); support = await w.staff('support');
  setStore({ put: async (k, d) => { files.set(k, Buffer.from(d)); }, get: async (k) => files.get(k) ?? null, remove: async (k) => { files.delete(k); } });
});
afterAll(() => { setStore(null); return h.close(); });

describe('becoming a commuter', () => {
  let me: UserActor, photo: string;
  it('is for people of 18 and over, to the day', async () => {
    const u = await person('teen');
    expect(await code(P.applyAsCommuter(h.db, u, { firstName: 'Teen', birthDate: '2008-12-28' }, now))).toBe('invalid');
    expect(await code(P.applyAsCommuter(h.db, u, { firstName: 'Teen', birthDate: '2008-12-27' }, now))).toBe('ok');
  });
  it('encrypts the document, strips its location, and logs every view', async () => {
    await P.applyAsCommuter(h.db, await person('mai'), { firstName: 'Mai', birthDate: '2000-01-01' }, now);
    me = await loadUserActor(h.db, 'mai');
    photo = (await sharp({ create: { width: 400, height: 250, channels: 3, background: '#0a7' } }).withExif({ IFD3: { GPSLatitude: '30/1 2/1 0/1' } }).jpeg().toBuffer()).toString('base64');
    expect(await code(P.reviewCommuter(h.db, support, me.commuterId!, 'verified', undefined, now))).toBe('conflict');
    const d = await P.uploadIdentity(h.db, me, 'national_id_front', photo, now);
    const raw = [...files.values()][0]!;
    expect(raw.toString()).toMatch(/^[\w-]+$/);
    expect(raw.toString('latin1')).not.toContain('JFIF');
    expect(await code(P.viewIdentity(h.db, me, d.id))).toBe('forbidden');
    expect(await code(P.viewIdentity(h.db, finance, d.id))).toBe('forbidden');
    const seen = await P.viewIdentity(h.db, support, d.id);
    const [before, after] = await Promise.all([sharp(Buffer.from(photo, 'base64')).metadata(), sharp(seen).metadata()]);
    expect(before.exif).toBeDefined();
    expect(after).toMatchObject({ format: 'jpeg', width: 400 });
    expect(after.exif).toBeUndefined();
    expect(await h.db.select().from(auditLogs).where(eq(auditLogs.action, 'identity.viewed'))).toHaveLength(1);
    expect(await code(P.uploadIdentity(h.db, me, 'selfie', Buffer.from('<svg onload=alert(1)>'.repeat(20)).toString('base64'), now))).toBe('invalid');
  });
  it('is verified by support, told so, and the document is deleted on time', async () => {
    await P.reviewCommuter(h.db, support, me.commuterId!, 'verified', undefined, now);
    expect((await P.inbox(h.db, me))[0]).toMatchObject({ kind: 'verification_verified' });
    expect(await P.deleteExpiredIdentity(h.db, now + 89 * 86_400_000)).toBe(0);
    expect(await P.deleteExpiredIdentity(h.db, now + 91 * 86_400_000)).toBe(1);
    expect(files.size).toBe(0);
    expect(await h.db.select().from(identityDocuments)).toHaveLength(0);
  });
});

describe('notifications', () => {
  it('waits for quiet hours to end and stops at the daily limit', async () => {
    const u = await w.commuter('quiet', 8, 7, '08:00');
    await P.saveWork(h.db, u, { rules: [], daysOff: [], paused: false, quietStartMin: 1320, quietEndMin: 480, dailyNotificationLimit: 2 });
    for (let i = 0; i < 4; i++) await h.db.insert(notifications).values({ userId: u.userId, kind: 'offer', createdAt: new Date(at('07:30')) });
    const mine = async (t: number) => (await P.duePushes(h.db, t)).filter((n) => n.userId === u.userId).length;
    expect(await mine(at('07:59'))).toBe(0);
    expect(await mine(at('08:00'))).toBe(2);
    expect(await mine(at('22:00'))).toBe(0);
  });
});

describe('messages and safety', () => {
  let rider: UserActor, id: string;
  it('lets only people in a parcel talk about it', async () => {
    await w.fund('shop', 1_000_000);
    rider = await w.commuter('rider', 0, 3, '09:00');
    const other = await w.commuter('other', 8, 7, '09:00');
    id = (await S.createShipment(h.db, shop, 'shop', parcel(0, 3, { cod: 0 }), undefined, now)).id;
    await S.confirmShipment(h.db, shop, id, now);
    await S.acceptOffer(h.db, rider, (await S.myOffers(h.db, rider, now))[0]!.id, now);
    const c = await P.openConversation(h.db, rider, { kind: 'shipment', shipmentId: id, body: 'أنا في المحطة' });
    expect((await P.readConversation(h.db, shop, c.id)).items[0]).toMatchObject({ mine: false, body: 'أنا في المحطة' });
    expect(await code(P.readConversation(h.db, other, c.id))).toBe('not_found');
    expect(await code(P.openConversation(h.db, other, { kind: 'shipment', shipmentId: id, body: 'hi' }))).toBe('not_found');
    expect(await code(P.readConversation(h.db, support, c.id))).toBe('not_found');
  });
  it('shares a handover without the sharer’s route, for four hours', async () => {
    const s = await P.shareHandover(h.db, rider, id, now);
    const view = await P.readShare(h.db, s.token, now);
    expect(view).toMatchObject({ firstName: 'rider', point: { en: 'Point 3' } });
    expect(JSON.stringify(view)).not.toMatch(/lat|trip|phone|Point 0/);
    expect(await code(P.readShare(h.db, s.token, now + 4 * 3_600_000 + 1))).toBe('not_found');
  });
  it('says plainly that nobody was called', async () => {
    expect(await P.safetyReport(h.db, rider, 'Someone is following me')).toMatchObject({ emergencyServicesCalled: false });
    expect(await h.db.select().from(incidents).where(eq(incidents.kind, 'personal_safety'))).toHaveLength(1);
  });
  it('pauses at once: open offers vanish and new ones do not come', async () => {
    const u = await w.commuter('pausing', 5, 7, '10:00');
    const first = await S.createShipment(h.db, shop, 'shop', parcel(5, 7), undefined, now); await S.confirmShipment(h.db, shop, first.id, now);
    expect(await S.myOffers(h.db, u, now)).toHaveLength(1);
    await P.pauseEverything(h.db, u, true);
    expect(await S.myOffers(h.db, u, now)).toHaveLength(0);
    const second = await S.createShipment(h.db, shop, 'shop', parcel(5, 7), undefined, now); await S.confirmShipment(h.db, shop, second.id, now);
    expect(await S.myOffers(h.db, u, now)).toHaveLength(0);
  });
});

describe('deleting an account', () => {
  it('waits for open parcels, then removes the person and keeps the books', async () => {
    const u = await w.commuter('leaver', 1, 2, '12:00'), id = u.commuterId!;
    await h.db.transaction((tx) => post(tx, { key: 'earn', kind: 'test', currency: 'EGP', lines: [{ account: accounts.revenue, amount: 3000 }, { account: accounts.commuterPayable(id), amount: -3000 }] }));
    expect(await code(P.deleteAccount(h.db, u))).toBe('conflict');
    const p = await P.requestCommuterPayout(h.db, u, 3000, 'all');
    expect(await code(P.requestCommuterPayout(h.db, u, 1000, 'more'))).toBe('limit_reached');
    await O.finishPayout(h.db, finance, p.id, 'paid', 'ref', now);
    await P.deleteAccount(h.db, u);
    expect(await code(loadUserActor(h.db, u.userId))).toBe('unauthenticated');
    expect(await h.db.select().from(trips).where(eq(trips.commuterId, id))).toHaveLength(0);
    expect(await h.db.select().from(tripInstances).where(eq(tripInstances.commuterId, id))).toHaveLength(0);
    expect(await h.db.select().from(matchOffers).where(eq(matchOffers.commuterId, id))).toHaveLength(0);
    expect(JSON.stringify([await h.db.select().from(users).where(eq(users.id, u.userId)), await h.db.select().from(commuters).where(eq(commuters.id, id))])).not.toContain('leaver@');
    const [r] = await h.db.select({ t: sql<string>`sum(${ledgerEntries.amount})` }).from(ledgerEntries);
    expect(Number(r!.t)).toBe(0);
  });
});

describe('operations', () => {
  it('returns a failed payout to the balance', async () => {
    await h.db.transaction((tx) => post(tx, { key: 'fund', kind: 'test', currency: 'EGP', lines: [{ account: accounts.bank, amount: 9000 }, { account: accounts.companyPayable('shop'), amount: -9000 }] }));
    const before = await balanceOf(h.db, accounts.companyPayable('shop')), p = await C.requestPayout(h.db, shop, 'shop', 9000, 'x');
    expect(await code(O.finishPayout(h.db, support, p.id, 'paid', undefined, now))).toBe('forbidden');
    await O.finishPayout(h.db, finance, p.id, 'failed', undefined, now);
    expect(await balanceOf(h.db, accounts.companyPayable('shop'))).toBe(before);
    expect(await code(O.finishPayout(h.db, finance, p.id, 'paid', undefined, now))).toBe('conflict');
  });
  it('opens each table only to its own team', async () => {
    const may = async (a: UserActor) => { const out: string[] = []; for (const t of O.adminTables) if ((await code(O.adminList(h.db, a, t))) === 'ok') out.push(t); return out; };
    expect(await may(shop)).toEqual([]);
    expect(await may(admin)).toEqual([...O.adminTables]);
    const [f, s] = [await may(finance), await may(support)];
    expect(f).toContain('ledger'); expect(f).not.toContain('commuters'); expect(f).not.toContain('users');
    expect(s).toContain('commuters'); expect(s).not.toContain('payouts'); expect(s).not.toContain('audit');
    expect(await code(O.setStaffRole(h.db, admin, admin.userId, null))).toBe('forbidden');
  });
  it('explains matching, compares prices and measures demand', async () => {
    const [s] = await h.db.select().from(shipments).where(eq(shipments.state, 'matching')).limit(1);
    const view = await O.inspectMatch(h.db, support, s!.id, now);
    expect(view.considered.length).toBeGreaterThan(0);
    expect(view.considered.every((c) => (c.fits ? c.score > 0 : c.why.length > 0))).toBe(true);
    const same = await O.previewPricing(h.db, finance, defaultPricing);
    expect(Math.abs(same.after.companyPrice - same.before.companyPrice)).toBeLessThan(same.sample * 5);
    const dearer = await O.previewPricing(h.db, finance, { ...defaultPricing, platformFee: 1500 });
    expect(dearer.after.commuterPayout).toBeLessThan(same.after.commuterPayout);
    expect((await O.demandSupply(h.db, admin, now))[0]).toMatchObject({ from: 'a', to: 'a' });
    expect(await O.health(h.db, admin, now)).toMatchObject({ healthy: false, alerts: expect.arrayContaining([expect.objectContaining({ code: 'open_incidents' })]) });
  });
  it('refuses a trust policy with a gap at the bottom', async () => {
    const l = { level: 1, minScore: 5, maxParcelValue: 1, maxParcels: 1, maxCashHeld: 0 };
    expect(await code(O.saveTrustPolicy(h.db, admin, [l]))).toBe('invalid');
    expect(await code(O.saveTrustPolicy(h.db, admin, [{ ...l, minScore: 0 }]))).toBe('ok');
  });
  it('restores a level after an accepted appeal', async () => {
    const u = await w.commuter('appealing', 1, 2, '12:00');
    const [e] = await h.db.insert(trustEvents).values({ commuterId: u.commuterId!, reason: 'parcel_lost_at_fault' }).returning();
    expect((await P.commuterHome(h.db, u)).trust.score).toBe(0);
    await P.appealTrust(h.db, u, e!.id, 'The point signed for it');
    await P.decideAppeal(h.db, support, e!.id, true);
    expect((await P.commuterHome(h.db, u)).trust.score).toBe(60);
  });
});
