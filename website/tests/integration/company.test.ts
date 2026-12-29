import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { eq } from 'drizzle-orm';
import { companyMembers, networkMembers, payouts, users, webhookDeliveries } from '@/db/schema';
import { loadKeyActor, loadUserActor, type UserActor } from '@/server/actor';
import * as C from '@/server/company';
import { keepUp, runJob } from '@/server/jobs';
import { post } from '@/server/ledger';
import { guardedLookup, isPrivateAddress } from '@/server/net';
import { confirmShipment, createShipment, myOffers } from '@/server/shipments';
import { deliverWebhooks, verifySignature } from '@/server/webhooks';
import { accounts } from '@/engines/ledger';
import { cashCollected } from '@/engines/settlement';
import { testDb } from '../test-db';
import { buildWorld, now, parcel } from '../world';

let h: Awaited<ReturnType<typeof testDb>>, w: Awaited<ReturnType<typeof buildWorld>>, shop: UserActor, rival: UserActor, staff: UserActor;
const code = async (p: Promise<unknown>): Promise<string> => { try { await p; return 'ok'; } catch (e) { return (e as { code?: string }).code ?? (e as Error).message; } };
beforeAll(async () => {
  h = await testDb(); w = await buildWorld(h.db); shop = await w.company('shop'); rival = await w.company('rival');
  await w.subscribe('shop', ['private_network', 'api']); await w.subscribe('rival', ['private_network']);
  await h.db.insert(users).values({ id: 'clerk', name: 'clerk', email: 'clerk@example.test' });
  await C.addTeamMember(h.db, shop, 'shop', 'Clerk@example.test');
  staff = await loadUserActor(h.db, 'clerk');
});
afterAll(() => h.close());

describe('who may do what', () => {
  it('keeps money, keys and settings with the owner, and everything inside the company', async () => {
    const settings = { networkMode: 'open' as const, ownCouriersFirst: false, overflowAfterMin: 30 };
    for (const [who, want] of [[staff, 'forbidden'], [rival, 'not_found']] as const) {
      expect(await code(C.createApiKey(h.db, who, 'shop', 'k', true))).toBe(want);
      expect(await code(C.requestPayout(h.db, who, 'shop', 1000, 'k'))).toBe(want);
      expect(await code(C.saveSettings(h.db, who, 'shop', settings))).toBe(want);
      expect(await code(C.listWebhooks(h.db, who, 'shop'))).toBe(want);
    }
    expect(await code(C.wallet(h.db, rival, 'shop'))).toBe('not_found');
    expect(await code(C.wallet(h.db, staff, 'shop'))).toBe('ok');
  });
  it('shows a key once, uses it, and stops it when revoked', async () => {
    const k = await C.createApiKey(h.db, shop, 'shop', 'site', false);
    expect(await loadKeyActor(h.db, k.key)).toMatchObject({ companyId: 'shop', testMode: false });
    expect(JSON.stringify(await C.listApiKeys(h.db, shop, 'shop'))).not.toContain(k.key);
    await C.revokeApiKey(h.db, shop, 'shop', k.id);
    expect(await code(loadKeyActor(h.db, k.key))).toBe('unauthenticated');
  });
  it('never removes the owner', async () => {
    const [owner] = await h.db.select().from(companyMembers).where(eq(companyMembers.userId, 'shop-owner'));
    expect(await code(C.removeTeamMember(h.db, shop, 'shop', owner!.id))).toBe('not_found');
  });
});

describe('private network', () => {
  it('offers a parcel only to approved members', async () => {
    const [ali, sara] = [await w.commuter('ali', 0, 3, '08:00'), await w.commuter('sara', 0, 3, '09:00')];
    const invite = await C.createInvite(h.db, shop, 'shop', 'Friends');
    expect(await code(C.joinNetwork(h.db, ali, 'WRONGCODE1'))).toBe('not_found');
    await C.joinNetwork(h.db, ali, invite.code.toLowerCase());
    const { members } = await C.listNetwork(h.db, shop, 'shop');
    expect(JSON.stringify(members)).not.toMatch(/phone|trip|area|commuterId/i);
    expect(await code(C.updateMember(h.db, rival, 'rival', members[0]!.id, { status: 'approved' }))).toBe('not_found');
    await C.updateMember(h.db, shop, 'shop', members[0]!.id, { status: 'approved' });
    await C.saveSettings(h.db, shop, 'shop', { networkMode: 'private', ownCouriersFirst: false, overflowAfterMin: 30 });
    const s = await createShipment(h.db, shop, 'shop', parcel(0, 3), undefined, now);
    await confirmShipment(h.db, shop, s.id, now);
    expect((await myOffers(h.db, ali, now)).map((o) => o.shipmentId)).toEqual([s.id]);
    expect(await myOffers(h.db, sara, now)).toEqual([]);
    expect(await h.db.select().from(networkMembers)).toHaveLength(1);
  });
});

describe('wallet', () => {
  it('pays out only what has really arrived, once, even with two requests together', async () => {
    const s = await createShipment(h.db, shop, 'shop', parcel(0, 3), undefined, now);
    await h.db.transaction((tx) => post(tx, cashCollected({ id: s.id, companyId: 'shop', currency: 'EGP', cod: 50_000 }, accounts.bank)!, s.id));
    expect(await C.wallet(h.db, shop, 'shop')).toMatchObject({ owed: 50_000, available: 50_000 });
    const r = await Promise.all([code(C.requestPayout(h.db, shop, 'shop', 40_000, 'a')), code(C.requestPayout(h.db, shop, 'shop', 40_000, 'b'))]);
    expect(r.sort()).toEqual(['limit_reached', 'ok']);
    expect(await C.wallet(h.db, shop, 'shop')).toMatchObject({ owed: 10_000, available: 10_000 });
    expect(await h.db.select().from(payouts)).toHaveLength(1);
  });
});

describe('import', () => {
  const head = C.importColumns.join(',');
  const row = (o: Record<string, string> = {}) => { const r: Record<string, string> = { reference: 'A1', category: 'fashion', description: '"Shirt, ""blue"""', size: 'M', weightG: '400', declaredValue: '650.50', cod: '650.50', originPointId: 'p0', destinationPointId: 'p3', recipientFirstName: 'منى', recipientPhone: '٠١٠١٢٣٤٥٦٧٨', deadline: '2026-12-27T21:00:00+02:00', ...o }; return C.importColumns.map((c) => r[c]).join(','); };
  it('creates the good rows, explains the bad ones, and repeats safely', async () => {
    const csv = `\ufeff${head}\r\n${row()}\r\n${row({ size: 'XL' })}\r\n${row({ recipientPhone: '12345678' })}\r\n${row({ category: 'medicine' })}\r\n`;
    const r = await C.importShipments(h.db, shop, 'shop', csv, 'batch-1', now);
    expect(r.created.map((c) => c.row)).toEqual([2]);
    expect(r.errors.map((e) => [e.row, e.field])).toEqual([[3, 'size'], [4, 'recipientPhone'], [5, '']]);
    expect((await C.importShipments(h.db, shop, 'shop', csv, 'batch-1', now)).created[0]!.id).toBe(r.created[0]!.id);
    expect(await code(C.importShipments(h.db, shop, 'shop', 'a,b\n1,2', 'x', now))).toBe('invalid');
  });
});

describe('webhooks', () => {
  let server: Server, url: string; const got: { sig: string; body: string }[] = []; let answer = 500;
  beforeAll(async () => {
    server = createServer((req, res) => { let body = ''; req.on('data', (d) => { body += d; }).on('end', () => { got.push({ sig: String(req.headers['belmarra-signature']), body }); res.statusCode = answer; res.end(); }); });
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/hook`;
  });
  afterAll(() => { delete process.env.ALLOW_LOCAL_WEBHOOKS; server.close(); });
  it('refuses addresses inside our own network', async () => {
    for (const u of ['http://example.com', 'https://127.0.0.1/x', 'https://169.254.169.254/latest', 'https://[::1]/', 'https://10.0.0.8', 'https://user:pw@example.com']) expect(await code(C.createWebhook(h.db, shop, 'shop', u, ['*']))).toBe('invalid');
    expect(['8.8.8.8', '1.1.1.1'].some(isPrivateAddress)).toBe(false);
    expect(['::ffff:10.0.0.1', '172.20.1.1', 'fd00::1'].every(isPrivateAddress)).toBe(true);
  });
  it('checks the address again at the moment of connecting', async () => {
    const r = await new Promise<string>((done) => guardedLookup('localhost', { all: true }, (e) => done(e?.message ?? 'connected')));
    expect(r).toBe('Private address refused');
  });
  it('signs each event, retries a failure, and does not send twice', async () => {
    process.env.ALLOW_LOCAL_WEBHOOKS = '1';
    const hook = await C.createWebhook(h.db, shop, 'shop', url, ['shipment.confirmed']);
    const s = await createShipment(h.db, shop, 'shop', parcel(0, 3), undefined, now);
    await confirmShipment(h.db, shop, s.id, now);
    const t = Date.now() + 1000;
    expect(await deliverWebhooks(h.db, t)).toEqual({ delivered: 0, failed: 1 });
    expect(await deliverWebhooks(h.db, t + 1000)).toEqual({ delivered: 0, failed: 0 });
    answer = 200;
    expect(await deliverWebhooks(h.db, t + 61_000)).toEqual({ delivered: 1, failed: 0 });
    expect(await deliverWebhooks(h.db, t + 9_000_000)).toEqual({ delivered: 0, failed: 0 });
    const last = got.at(-1)!;
    expect(verifySignature(hook.secret, last.sig, last.body, t + 61_000)).toBe(true);
    expect(verifySignature(hook.secret, last.sig, `${last.body} `, t + 61_000)).toBe(false);
    expect(verifySignature(hook.secret, last.sig, last.body, t + 9_000_000)).toBe(false);
    expect(last.body).not.toMatch(/Mona|2010/);
    expect((await h.db.select().from(webhookDeliveries))[0]).toMatchObject({ status: 'delivered', attempts: 2 });
  });
});

describe('jobs', () => {
  it('runs once per slot', async () => {
    const [a, b] = await Promise.all([runJob(h.db, 'match', now), runJob(h.db, 'match', now)]);
    expect([a, b].filter((x) => (x as { skipped?: boolean }).skipped)).toHaveLength(1);
    expect(await runJob(h.db, 'expire-offers', now + 86_400_000)).toMatchObject({ expired: expect.any(Number) });
    await runJob(h.db, 'clean', now);
  });
  it('does the work of a request at once where no scheduler exists', async () => {
    const t = Date.now() + 86_400_000;
    expect(await keepUp(h.db, true, t)).toEqual(['expire-offers', 'match']);
    // Another visitor in the same minute changes nothing, so nothing runs; an hour later one look is enough.
    expect(await keepUp(h.db, false, t + 1000)).toEqual([]);
    expect(await keepUp(h.db, false, t + 3_600_000)).toEqual(['expire-offers', 'match']);
    // Notices are sent only when a real service is connected.
    vi.stubEnv('PUSH_DRIVER', 'expo');
    expect(await keepUp(h.db, true, t + 7_200_000)).toEqual(['expire-offers', 'match', 'push']);
    vi.unstubAllEnvs();
  });
});
