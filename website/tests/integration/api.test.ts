import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { eq } from 'drizzle-orm';
import { apiKeys, commuters, otpCodes, trips, tripInstances, users, verifications } from '@/db/schema';
import { endpoints, handle, openApiDocument } from '@/server/api';
import { createAuth, type Auth } from '@/server/auth';
import { sha256 } from '@/server/crypto';
import { sendOtp, verifyOtp } from '@/server/otp';
import { testDb } from '../test-db';
import { buildWorld, now, parcel } from '../world';

let h: Awaited<ReturnType<typeof testDb>>, auth: Auth, w: Awaited<ReturnType<typeof buildWorld>>;
const site = 'http://localhost:4310';
const call = async (method: string, path: string, o: { body?: unknown; headers?: Record<string, string> } = {}) => {
  const r = await handle(new Request(`${site}/api/v1${path}`, { method, headers: { 'content-type': 'application/json', ...o.headers }, ...(o.body !== undefined ? { body: JSON.stringify(o.body) } : {}) }), { db: h.db, auth, now });
  return { status: r.status, body: await r.json() as Record<string, never> & { error?: { code: string }; items?: unknown[]; ids?: string[]; id?: string; nextCursor?: string | null } };
};
const post = (path: string, body: unknown) => auth.handler(new Request(`${site}/api/auth/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: site }, body: JSON.stringify(body) }));
const signUp = async (email: string): Promise<{ cookie: string; id: string }> => {
  const r = await post('sign-up/email', { email, password: 'a-long-password', name: 'Test' });
  const cookie = r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  const [u] = await h.db.select().from(users).where(eq(users.email, email));
  if (!u) throw new Error(`Sign-up answered ${r.status}: ${await r.text()}`);
  return { cookie, id: u.id };
};
const key = { authorization: 'Bearer bm_test_abc' };
beforeAll(async () => {
  h = await testDb(); auth = createAuth(h.db); w = await buildWorld(h.db);
  await w.company('shop'); await w.company('rival');
  await h.db.insert(apiKeys).values({ companyId: 'shop', name: 'k', prefix: 'bm_test_a', keyHash: sha256('bm_test_abc') });
});
afterAll(() => h.close());

describe('api', () => {
  it('answers with consistent errors', async () => {
    expect(await call('GET', '/nowhere')).toMatchObject({ status: 404, body: { error: { code: 'not_found' } } });
    expect((await call('DELETE', '/areas')).status).toBe(405);
    expect(await call('GET', '/trips')).toMatchObject({ status: 401, body: { error: { code: 'unauthenticated' } } });
    expect((await call('GET', '/trips', { headers: key })).status).toBe(403);
    expect((await call('GET', '/shipments/x', { headers: { authorization: 'Bearer bm_test_wrong' } })).status).toBe(401);
    expect(await call('POST', '/companies/shop/shipments', { headers: key, body: { category: 'fashion' } })).toMatchObject({ status: 422, body: { error: { code: 'invalid' } } });
  });
  it('pages through shipments without gaps or repeats, inside one company', async () => {
    const made = [];
    for (let i = 0; i < 5; i++) made.push((await call('POST', '/companies/shop/shipments', { headers: { ...key, 'idempotency-key': `n-${i}` }, body: parcel(0, 3) })).body.id);
    expect((await call('POST', '/companies/shop/shipments', { headers: { ...key, 'idempotency-key': 'n-0' }, body: parcel(0, 3) })).body.id).toBe(made[0]);
    const seen: string[] = []; let cursor = '';
    for (let page = 0; page < 5; page++) {
      const r = await call('GET', `/companies/shop/shipments?limit=2${cursor && `&cursor=${cursor}`}`, { headers: key });
      seen.push(...(r.body.items as { id: string }[]).map((x) => x.id));
      if (!r.body.nextCursor) break;
      cursor = r.body.nextCursor;
    }
    expect(seen.sort()).toEqual([...made].sort());
    expect((await call('GET', '/companies/rival/shipments', { headers: key })).status).toBe(404);
    const one = (await call('GET', `/shipments/${made[0]}`, { headers: key })).body as unknown as { price: number };
    expect(one.price).toBeGreaterThan(0);
    expect(JSON.stringify(one)).not.toMatch(/cipher|hash|snapshot/i);
  });
  it('documents every endpoint it serves', () => {
    const doc = openApiDocument();
    expect(Object.values(doc.paths).flatMap((p) => Object.keys(p))).toHaveLength(endpoints.length);
  });
});

describe('accounts', () => {
  it('refuses a staff role sent at sign-up, and a write from another site', async () => {
    expect((await post('sign-up/email', { email: 'boss@example.test', password: 'a-long-password', name: 'Boss', staffRole: 'admin' })).status).toBe(400);
    expect(await h.db.select().from(users).where(eq(users.email, 'boss@example.test'))).toHaveLength(0);
    const u = await signUp('mona@example.test');
    const [row] = await h.db.select().from(users).where(eq(users.id, u.id));
    expect(row!.staffRole).toBeNull();
    expect((await call('GET', '/offers', { headers: { cookie: u.cookie } })).status).toBe(403);
    expect((await call('POST', '/cash/deposits', { headers: { cookie: u.cookie, origin: 'https://evil.test', 'idempotency-key': 'x' }, body: { shipmentIds: ['a'] } })).body.error?.code).toBe('forbidden');
  });
  it('changes a forgotten password once, tells nobody who has an account, and signs other devices out', async () => {
    const u = await signUp('lost@example.test'), said: string[] = [], spy = vi.spyOn(console, 'info').mockImplementation((x: string) => { said.push(x); });
    try {
      const known = await post('request-password-reset', { email: 'lost@example.test' }), unknown = await post('request-password-reset', { email: 'nobody@example.test' });
      expect([known.status, await known.text()]).toEqual([unknown.status, await unknown.text()]);
      await vi.waitFor(() => expect(said).toHaveLength(1));
      const token = /\/ar\/sign-in\?reset=(\S+)/.exec(said[0]!)![1];
      expect((await post('reset-password', { newPassword: 'short', token })).status).toBe(400);
      expect((await post('reset-password', { newPassword: 'another-long-password', token })).status).toBe(200);
      expect((await post('reset-password', { newPassword: 'a-third-long-password', token })).status).toBe(400);
      expect((await call('GET', '/me', { headers: { cookie: u.cookie } })).status).toBe(401);
      expect((await post('sign-in/email', { email: 'lost@example.test', password: 'a-long-password' })).status).toBe(401);
      expect((await post('sign-in/email', { email: 'lost@example.test', password: 'another-long-password' })).status).toBe(200);
      for (let i = 0; i < 6; i++) await post('request-password-reset', { email: 'lost@example.test' });
      await new Promise((done) => setTimeout(done, 300));
      expect(said.length).toBeLessThanOrEqual(4);
    } finally { spy.mockRestore(); }
  });
  it('lets only the owner see, pause and delete a trip', async () => {
    const [a, b] = [await signUp('a@example.test'), await signUp('b@example.test')];
    for (const [i, u] of [a, b].entries()) await h.db.insert(commuters).values({ userId: u.id, firstName: `C${i}`, status: 'verified' });
    const body = { fromPointId: 'p0', toPointId: 'p5', transportMode: 'metro', days: [0, 1, 2], departsAt: '08:00', returnsAt: '16:00' };
    const add = () => call('POST', '/trips', { headers: { cookie: a.cookie, 'idempotency-key': 'trip-1' }, body });
    const first = await add();
    expect(first.body.ids).toHaveLength(2);
    expect((await add()).body.ids).toEqual(first.body.ids);
    const id = first.body.ids![0]!;
    expect((await call('GET', '/trips', { headers: { cookie: b.cookie } })).body.items).toEqual([]);
    expect((await call('DELETE', `/trips/${id}`, { headers: { cookie: b.cookie } })).status).toBe(404);
    expect((await call('PATCH', `/trips/${id}`, { headers: { cookie: a.cookie }, body: { status: 'paused' } })).status).toBe(200);
    expect((await call('DELETE', `/trips/${id}`, { headers: { cookie: a.cookie } })).status).toBe(200);
    expect(await h.db.select().from(trips).where(eq(trips.id, id))).toHaveLength(0);
    expect(await h.db.select().from(tripInstances).where(eq(tripInstances.tripId, id))).toHaveLength(0);
  });
});

describe('one-time codes', () => {
  const phone = '+201012345678';
  const issue = async (at: number, p = phone) => { let text = ''; await sendOtp(h.db, p, 'sign-in', at, async (_, t) => { text = t; }); return text.slice(0, 6); };
  it('stores a hash, works once and expires', async () => {
    const code = await issue(now);
    expect(JSON.stringify(await h.db.select().from(otpCodes))).not.toContain(code);
    expect(await verifyOtp(h.db, phone, 'reset', code, now)).toBe(false);
    expect(await verifyOtp(h.db, phone, 'sign-in', code, now)).toBe(true);
    expect(await verifyOtp(h.db, phone, 'sign-in', code, now)).toBe(false);
    const late = await issue(now + 61_000);
    expect(await verifyOtp(h.db, phone, 'sign-in', late, now + 61_000 + 301_000)).toBe(false);
  });
  it('limits messages and guesses', async () => {
    const p = '+201112345678', code = await issue(now, p);
    await expect(issue(now + 1000, p)).rejects.toMatchObject({ code: 'too_many_requests' });
    const wrong = code === '000000' ? '111111' : '000000';
    await Promise.all(Array.from({ length: 5 }, () => verifyOtp(h.db, p, 'sign-in', wrong, now)));
    expect(await verifyOtp(h.db, p, 'sign-in', code, now)).toBe(false);
  });
  it('signs a person in through the real endpoints without leaving a usable code behind', async () => {
    const p = '+201212345678'; let sent = '';
    const log = console.info; console.info = (m: string) => { sent = /\] (\d{6})/.exec(m)?.[1] ?? ''; };
    try { expect((await post('phone-number/send-otp', { phoneNumber: p })).status).toBe(200); } finally { console.info = log; }
    const rows = await h.db.select().from(verifications);
    expect(sent).toMatch(/^\d{6}$/);
    expect(JSON.stringify(rows)).not.toContain(sent);
    const plugin = /^(\d+):/.exec(rows.find((r) => r.identifier.includes(p))?.value ?? '')?.[1];
    if (plugin) expect((await post('phone-number/verify', { phoneNumber: p, code: plugin })).status).toBe(400);
    const ok = await post('phone-number/verify', { phoneNumber: p, code: sent });
    expect(ok.status).toBe(200);
    expect(ok.headers.getSetCookie().join()).toContain('session_token');
  });
});
