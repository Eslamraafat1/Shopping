import { createHmac, generateKeyPairSync } from 'node:crypto';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { eq } from 'drizzle-orm';
import { notifications, payments, plans, pushTokens, shipments, storeOrders, subscriptions } from '@/db/schema';
import { accounts } from '@/engines/ledger';
import type { UserActor } from '@/server/actor';
import { connectCall, sendEmail, sendPush, sendWhatsApp } from '@/server/adapters/messaging';
import { paymobSignature, signLocal, tapSignature } from '@/server/adapters/payments';
import { sms } from '@/server/adapters/sms';
import { store } from '@/server/adapters/storage';
import { balanceOf } from '@/server/ledger';
import { receivePayment, startPayment } from '@/server/payments';
import { pushDue } from '@/server/push';
import { connectStore, receiveOrder } from '@/server/stores';
import { startMock } from '../../scripts/mock-providers.mjs';
import { testDb } from '../test-db';
import { at, buildWorld, now } from '../world';

type Mock = { url: string; calls: { path: string; body: string }[]; fail: number[]; close: () => Promise<void> };
let h: Awaited<ReturnType<typeof testDb>>, w: Awaited<ReturnType<typeof buildWorld>>, shop: UserActor, mock: Mock;
const code = async (p: Promise<unknown>): Promise<string> => { try { await p; return 'ok'; } catch (e) { return (e as { code?: string }).code ?? (e as Error).message; } };
beforeAll(async () => { h = await testDb(); w = await buildWorld(h.db); shop = await w.company('shop'); mock = (await startMock()) as Mock; });
afterAll(async () => { await mock.close(); await h.close(); });
beforeEach(() => {
  const env: Record<string, string> = { PROVIDER_RETRY_MS: '1', PAYMOB_API_BASE: mock.url, PAYMOB_SECRET_KEY: 'pm_secret', PAYMOB_PUBLIC_KEY: 'pm_public', PAYMOB_INTEGRATION_IDS: '12, card', PAYMOB_HMAC_SECRET: 'pm_hmac', TAP_API_BASE: mock.url, TAP_SECRET_KEY: 'tap_secret',
    TWILIO_API_BASE: mock.url, TWILIO_ACCOUNT_SID: 'AC1', TWILIO_AUTH_TOKEN: 'tw', TWILIO_FROM: '+10000000000', TWILIO_CALLER_ID: '+10000000000', WHATSAPP_API_BASE: mock.url, WHATSAPP_ACCESS_TOKEN: 'wa', WHATSAPP_PHONE_NUMBER_ID: '99', RESEND_API_BASE: mock.url, RESEND_API_KEY: 're', EMAIL_FROM: 'a@example.test', EXPO_PUSH_BASE: mock.url, S3_ENDPOINT: mock.url, S3_BUCKET: 'bucket', S3_ACCESS_KEY_ID: 'AK', S3_SECRET_ACCESS_KEY: 's3secret' };
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
});
afterEach(() => { vi.unstubAllEnvs(); mock.fail.length = 0; });

describe('payments', () => {
  const site = 'https://site.example';
  const paymobMessage = (id: string, o: Record<string, unknown> = {}) => ({ type: 'TRANSACTION', obj: { id: 7, amount_cents: 50_000, created_at: '2026-12-27T10:00:00', currency: 'EGP', error_occured: false, has_parent_transaction: false, integration_id: 12, is_3d_secure: true, is_auth: false, is_capture: false, is_refunded: false, is_standalone_payment: true, is_voided: false, order: { id: 3, merchant_order_id: id }, owner: 1, pending: false, source_data: { pan: '2346', sub_type: 'MasterCard', type: 'card' }, success: true, ...o } });
  const deliver = (m: ReturnType<typeof paymobMessage>, secret = 'pm_hmac') => receivePayment(h.db, 'paymob', { url: new URL(`${site}/x?hmac=${paymobSignature(m.obj, secret)}`), headers: new Headers(), body: JSON.stringify(m) }, now);
  it('concatenates Paymob’s twenty fields in its documented order', () => {
    const plain = '50000' + '2026-12-27T10:00:00' + 'EGP' + 'false' + 'false' + '7' + '12' + 'true' + 'false' + 'false' + 'false' + 'true' + 'false' + '3' + '1' + 'false' + '2346' + 'MasterCard' + 'card' + 'true';
    expect(paymobSignature(paymobMessage('x').obj, 'k')).toBe(createHmac('sha512', 'k').update(plain).digest('hex'));
  });
  it('tops up through Paymob only on a genuine message, once', async () => {
    vi.stubEnv('PAYMENT_DRIVER', 'paymob');
    const p = await startPayment(h.db, shop, 'shop', { purpose: 'top_up', amount: 50_000 }, 'k1', site);
    expect(p.url).toBe('https://eg.checkout.paymob.com/?publicKey=pm_public&clientSecret=cs_1');
    expect(JSON.parse(mock.calls.at(-1)!.body)).toMatchObject({ amount: 50_000, payment_methods: [12, 'card'], special_reference: p.id });
    expect(await code(deliver(paymobMessage(p.id!), 'wrong'))).toBe('unauthenticated');
    expect(await code(deliver(paymobMessage(p.id!, { amount_cents: 100 })))).toBe('conflict');
    expect(await deliver(paymobMessage(p.id!, { pending: true, success: false }))).toEqual({ status: 'pending' });
    expect(await deliver(paymobMessage(p.id!))).toEqual({ status: 'paid' });
    expect(await deliver(paymobMessage(p.id!))).toEqual({ status: 'paid' });
    expect(await balanceOf(h.db, accounts.companyPayable('shop'))).toBe(-50_000);
  });
  it('activates a plan through Tap', async () => {
    vi.stubEnv('PAYMENT_DRIVER', 'tap');
    await h.db.insert(plans).values({ id: 'net', slug: 'net', nameAr: 'ش', nameEn: 'N', audience: 'brand', monthlyPrice: 49_900, features: [] });
    const p = await startPayment(h.db, shop, 'shop', { purpose: 'subscription', planId: 'net' }, 'k2', site);
    const c = { id: 'chg_1', amount: 499, currency: 'EGP', status: 'CAPTURED', reference: { gateway: 'g', payment: 'p' }, transaction: { created: '1' }, metadata: { paymentId: p.id! } };
    expect(tapSignature(c, 's')).toBe(createHmac('sha256', 's').update('x_idchg_1x_amount499.00x_currencyEGPx_gateway_referencegx_payment_referencepx_statusCAPTUREDx_created1').digest('hex'));
    const send = (secret: string) => receivePayment(h.db, 'tap', { url: new URL(site), headers: new Headers({ hashstring: tapSignature(c, secret) }), body: JSON.stringify(c) }, now);
    expect(await code(send('nope'))).toBe('unauthenticated');
    expect(await send('tap_secret')).toEqual({ status: 'paid' });
    expect((await h.db.select().from(subscriptions))[0]).toMatchObject({ planId: 'net', status: 'active' });
  });
  it('records a decline, reports an outage, and keeps the local driver out of production', async () => {
    const p = await startPayment(h.db, shop, 'shop', { purpose: 'top_up', amount: 1000 }, 'k3', site);
    const body = JSON.stringify({ paymentId: p.id, providerRef: 'r', amount: 1000, currency: 'EGP', status: 'failed' });
    expect(await receivePayment(h.db, 'local', { url: new URL(site), headers: new Headers({ 'x-local-signature': signLocal(body) }), body }, now)).toEqual({ status: 'failed' });
    vi.stubEnv('PAYMENT_DRIVER', 'paymob'); mock.fail.push(503);
    expect(await code(startPayment(h.db, shop, 'shop', { purpose: 'top_up', amount: 1000 }, 'k4', site))).toBe('Paymob answered 503');
    vi.stubEnv('PAYMENT_DRIVER', 'local'); vi.stubEnv('NODE_ENV', 'production'); vi.stubEnv('APP_SECRET', 'x'.repeat(32));
    expect(await code(startPayment(h.db, shop, 'shop', { purpose: 'top_up', amount: 1000 }, 'k5', site))).toMatch(/refuses to run in production/);
    expect(await h.db.select().from(payments).where(eq(payments.status, 'paid'))).toHaveLength(2);
  });
});

describe('shops', () => {
  beforeAll(() => w.subscribe('shop', ['api']));
  const connect = (kind: 'shopify' | 'woocommerce') => connectStore(h.db, shop, 'shop', { kind, shopDomain: 'x.example', secret: 'shop-secret', originPointId: 'p0', category: 'fashion' });
  const sig = (b: string, k = 'shop-secret') => createHmac('sha256', k).update(b).digest('base64');
  it('drafts a Shopify order once, and leaves an unclear area to a person', async () => {
    await h.db.update((await import('@/db/schema')).areas).set({ nameEn: 'Maadi', nameAr: 'المعادي' });
    const c = await connect('shopify');
    const order = (id: number, city: string) => JSON.stringify({ id, name: `#${id}`, total_price: '404.95', financial_status: 'pending', total_weight: 600, shipping_address: { first_name: 'منى', phone: '01012345678', city }, line_items: [{ title: 'Shirt', quantity: 2 }] });
    const send = (b: string, k?: string) => receiveOrder(h.db, c.id, new Headers({ 'x-shopify-hmac-sha256': sig(b, k), 'x-shopify-topic': 'orders/create' }), b, now);
    expect(await code(send(order(1, 'المعادى'), 'bad'))).toBe('unauthenticated');
    expect(await send(order(1, 'المعادى'))).toEqual({ status: 'drafted' });
    expect(await send(order(1, 'المعادى'))).toEqual({ status: 'duplicate' });
    expect(await send(order(2, 'Atlantis'))).toEqual({ status: 'needs_attention' });
    const [s] = await h.db.select().from(shipments);
    expect(s).toMatchObject({ state: 'draft', reference: '#1', cod: 40_495, declaredValue: 40_495, size: 'M', weightG: 600, testMode: false });
    expect(await h.db.select().from(storeOrders)).toHaveLength(2);
  });
  it('drafts a WooCommerce order, with no cash when it is already paid', async () => {
    const c = await connect('woocommerce');
    const b = JSON.stringify({ id: 5, number: '5', total: '100.00', payment_method: 'stripe', shipping: { first_name: 'Omar', phone: '', city: 'Maadi' }, billing: { phone: '01112345678' }, line_items: [{ name: 'Mug', quantity: 1 }] });
    expect(await receiveOrder(h.db, c.id, new Headers({ 'x-wc-webhook-signature': sig(b), 'x-wc-webhook-topic': 'order.created' }), b, now)).toEqual({ status: 'drafted' });
    expect((await h.db.select().from(shipments).where(eq(shipments.reference, '5')))[0]).toMatchObject({ cod: 0, size: 'S' });
  });
});

describe('messages, calls, push and files', () => {
  it('speaks each provider’s format', async () => {
    for (const [k, v] of [['SMS_DRIVER', 'twilio'], ['CALL_DRIVER', 'twilio'], ['WHATSAPP_DRIVER', 'cloud'], ['EMAIL_DRIVER', 'resend']] as const) vi.stubEnv(k, v);
    await sms().send('+201012345678', 'hi'); await sendWhatsApp('+201012345678', 'on_the_way', 'ar', ['منى']); await sendEmail('b@example.test', 's', '<p>x</p>', 'x'); await connectCall('+201012345678', '+201112345678');
    expect(new URLSearchParams(mock.calls.at(-1)!.body).get('Twiml')).toContain('<Number>+201112345678</Number>');
    expect(await code(connectCall('+2010</Number>', '+201112345678'))).toMatch(/E.164/);
    vi.stubEnv('RESEND_API_KEY', 'wrong');
    expect(await code(sendEmail('b@example.test', 's', 'x', 'x'))).toBe('Resend answered 401');
  });
  it('pushes in hundreds, retries an outage, and forgets dead phones', async () => {
    vi.stubEnv('PUSH_DRIVER', 'expo'); mock.fail.push(503);
    const before = mock.calls.length;
    await sendPush(Array.from({ length: 150 }, (_, i) => ({ token: `t${i}`, title: 'a', body: 'b', data: {} })));
    expect(mock.calls.length - before).toBe(3);
    const u = await w.commuter('phone', 0, 3, '10:00');
    await h.db.insert(pushTokens).values([{ userId: u.userId, token: 'ExponentPushToken[live]', platform: 'ios' }, { userId: u.userId, token: 'ExponentPushToken[dead]', platform: 'android' }]);
    await h.db.insert(notifications).values({ userId: u.userId, kind: 'offer', createdAt: new Date(at('12:00')) });
    expect(await pushDue(h.db, at('12:01'))).toEqual({ sent: 1, removed: 1 });
    expect(await pushDue(h.db, at('12:02'))).toEqual({ sent: 0, removed: 0 });
    expect(await h.db.select().from(pushTokens)).toHaveLength(1);
  });
  it('pushes to Android through Firebase and leaves Expo tokens to Expo', async () => {
    const key = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(), file = JSON.stringify({ project_id: 'demo-app', client_email: 'push@demo-app.example', private_key: key });
    for (const [k, v] of [['PUSH_DRIVER', 'firebase'], ['FIREBASE_API_BASE', mock.url], ['FIREBASE_TOKEN_URL', `${mock.url}/token`], ['FIREBASE_SERVICE_ACCOUNT', Buffer.from(file).toString('base64')]] as const) vi.stubEnv(k, v);
    const one = (token: string) => ({ token, title: 'طرد على سكتك', body: 'افتح التطبيق', data: { kind: 'offer', shipmentId: 's1' } }), before = mock.calls.length;
    expect(await sendPush([one('good-1'), one('dead-1'), one('broken-1'), one('ExponentPushToken[live]'), one('ExponentPushToken[dead]')])).toEqual({ dead: ['dead-1', 'ExponentPushToken[dead]'] });
    const made = mock.calls.slice(before), first = made.find((c) => c.path.endsWith('messages:send'))!;
    expect(made.filter((c) => c.path === '/token')).toHaveLength(1);
    const { data } = (JSON.parse(first.body) as { message: { data: Record<string, string> } }).message;
    expect(data).toMatchObject({ title: 'طرد على سكتك', message: 'افتح التطبيق', channelId: 'default' });
    expect(JSON.parse(data.body!)).toEqual({ kind: 'offer', shipmentId: 's1' });
    expect(await code(sendPush([one('broken-1')]))).toBe('Firebase answered 400');
    vi.stubEnv('FIREBASE_SERVICE_ACCOUNT', '{"private_key":"secret"}');
    expect(await code(sendPush([one('good-1')]))).toBe('FIREBASE_SERVICE_ACCOUNT is not a Firebase service account file');
  });
  it('stores private files in a signed bucket, or on disk, and refuses to climb out', async () => {
    vi.stubEnv('STORAGE_DRIVER', 's3');
    await store().put('identity/a', Buffer.from('secret'));
    expect((await store().get('identity/a'))?.toString()).toBe('secret');
    await store().remove('identity/a');
    expect(await store().get('identity/a')).toBeNull();
    vi.stubEnv('S3_SECRET_ACCESS_KEY', 'wrong');
    expect(await code(store().put('identity/a', Buffer.from('x')))).toMatch(/403/);
    vi.stubEnv('STORAGE_DRIVER', 'disk');
    expect(await code(store().get('../../package.json'))).toBe('Invalid storage key');
  });
});
