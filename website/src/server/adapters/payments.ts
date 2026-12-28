import { brand } from '@/config/brand';
import { createHmac } from 'node:crypto';
import { z } from 'zod';
import { safeEqual } from '../crypto';
import { call, isProduction, need } from './http';

export type Checkout = { id: string; amount: number; currency: string; email: string; name: string; phone: string | null; returnUrl: string; callbackUrl: string };
export type Paid = { paymentId: string; providerRef: string; amount: number; currency: string; status: 'paid' | 'failed' | 'pending' };
export type PaymentProvider = {
  name: 'local' | 'paymob' | 'tap';
  start: (c: Checkout) => Promise<{ url: string; providerRef: string | null }>;
  /** Returns null when the signature is wrong. Nothing is read from the message before that check. */
  verify: (request: { url: URL; headers: Headers; body: string }) => Paid | null;
};

const paymobFields = ['amount_cents', 'created_at', 'currency', 'error_occured', 'has_parent_transaction', 'id', 'integration_id', 'is_3d_secure', 'is_auth', 'is_capture', 'is_refunded', 'is_standalone_payment', 'is_voided', 'order.id', 'owner', 'pending', 'source_data.pan', 'source_data.sub_type', 'source_data.type', 'success'];
const at = (o: unknown, path: string): unknown => path.split('.').reduce<unknown>((v, k) => (v as Record<string, unknown> | null | undefined)?.[k], o);
export const paymobSignature = (obj: unknown, secret: string): string => createHmac('sha512', secret).update(paymobFields.map((f) => String(at(obj, f) ?? '')).join('')).digest('hex');
const paymobTransaction = z.object({ id: z.number(), amount_cents: z.number(), currency: z.string(), success: z.boolean(), pending: z.boolean(), is_voided: z.boolean(), is_refunded: z.boolean(), order: z.object({ merchant_order_id: z.string() }) });

/** Paymob Intention API. Egypt. Amounts are already in cents. */
const paymob: PaymentProvider = {
  name: 'paymob',
  async start(c) {
    const [secret, publicKey, integrations] = need('Paymob', 'PAYMOB_SECRET_KEY', 'PAYMOB_PUBLIC_KEY', 'PAYMOB_INTEGRATION_IDS');
    const base = process.env.PAYMOB_API_BASE ?? 'https://accept.paymob.com';
    const [first, ...rest] = c.name.split(' ');
    const r = z.object({ id: z.string(), client_secret: z.string() }).parse(await call('Paymob', `${base}/v1/intention/`, { method: 'POST', headers: { authorization: `Token ${secret}`, 'content-type': 'application/json' },
      body: JSON.stringify({ amount: c.amount, currency: c.currency, payment_methods: integrations!.split(',').map((x) => (/^\d+$/.test(x.trim()) ? Number(x) : x.trim())), items: [{ name: `${brand.name.en}`, amount: c.amount, quantity: 1 }],
        billing_data: { first_name: first || 'NA', last_name: rest.join(' ') || 'NA', email: c.email, phone_number: c.phone ?? 'NA' }, special_reference: c.id, notification_url: c.callbackUrl, redirection_url: c.returnUrl }) }));
    const checkout = process.env.PAYMOB_CHECKOUT_BASE ?? 'https://eg.checkout.paymob.com';
    return { url: `${checkout}/?${new URLSearchParams({ publicKey: publicKey!, clientSecret: r.client_secret })}`, providerRef: null };
  },
  verify({ url, body }) {
    const [secret] = need('Paymob', 'PAYMOB_HMAC_SECRET');
    const message = parse(body) as { type?: string; obj?: unknown } | null;
    if (message?.type !== 'TRANSACTION' || !safeEqual(url.searchParams.get('hmac') ?? '', paymobSignature(message.obj, secret!))) return null;
    const t = paymobTransaction.parse(message.obj);
    return { paymentId: t.order.merchant_order_id, providerRef: String(t.id), amount: t.amount_cents, currency: t.currency, status: t.pending ? 'pending' : t.success && !t.is_voided && !t.is_refunded ? 'paid' : 'failed' };
  },
};

const tapDecimals: Record<string, number> = { AED: 2, BHD: 3, KWD: 3, OMR: 3, QAR: 2, SAR: 2, USD: 2, EGP: 2, JOD: 3 };
const tapCharge = z.object({ id: z.string(), amount: z.number(), currency: z.string(), status: z.string(), reference: z.object({ gateway: z.string().optional(), payment: z.string().optional() }).optional(), transaction: z.object({ created: z.union([z.string(), z.number()]) }), metadata: z.object({ paymentId: z.string() }) });
type TapCharge = z.output<typeof tapCharge>;
export const tapSignature = (c: Omit<TapCharge, 'metadata'>, secret: string): string => createHmac('sha256', secret).update(
  `x_id${c.id}x_amount${c.amount.toFixed(tapDecimals[c.currency] ?? 2)}x_currency${c.currency}x_gateway_reference${c.reference?.gateway ?? ''}x_payment_reference${c.reference?.payment ?? ''}x_status${c.status}x_created${c.transaction.created}`).digest('hex');

/** Tap Charges API. Gulf countries. Amounts are decimal numbers. */
const tap: PaymentProvider = {
  name: 'tap',
  async start(c) {
    const [secret] = need('Tap', 'TAP_SECRET_KEY');
    const r = z.object({ id: z.string(), transaction: z.object({ url: z.url() }) }).parse(await call('Tap', `${process.env.TAP_API_BASE ?? 'https://api.tap.company'}/v2/charges`, { method: 'POST', headers: { authorization: `Bearer ${secret}`, 'content-type': 'application/json' },
      body: JSON.stringify({ amount: c.amount / 100, currency: c.currency, customer: { first_name: c.name, email: c.email }, source: { id: 'src_all' }, redirect: { url: c.returnUrl }, post: { url: c.callbackUrl }, metadata: { paymentId: c.id } }) }));
    return { url: r.transaction.url, providerRef: r.id };
  },
  verify({ headers, body }) {
    const [secret] = need('Tap', 'TAP_SECRET_KEY');
    const parsed = tapCharge.safeParse(parse(body));
    if (!parsed.success || !safeEqual(headers.get('hashstring') ?? '', tapSignature(parsed.data, secret!))) return null;
    const c = parsed.data;
    return { paymentId: c.metadata.paymentId, providerRef: c.id, amount: Math.round(c.amount * 100), currency: c.currency, status: c.status === 'CAPTURED' ? 'paid' : ['INITIATED', 'IN_PROGRESS', 'AUTHORIZED'].includes(c.status) ? 'pending' : 'failed' };
  },
};

/** No account needed: a page on this site stands in for the provider. Refuses production. */
const localSignature = (body: string): string => createHmac('sha256', 'local-payments').update(body).digest('hex');
export const signLocal = localSignature;
const local: PaymentProvider = {
  name: 'local',
  async start(c) {
    if (isProduction()) throw new Error('The local payment driver refuses to run in production');
    return { url: `${new URL(c.returnUrl).origin}/api/local-checkout?payment=${encodeURIComponent(c.id)}`, providerRef: null };
  },
  verify({ headers, body }) {
    if (isProduction() || !safeEqual(headers.get('x-local-signature') ?? '', localSignature(body))) return null;
    return z.object({ paymentId: z.string(), providerRef: z.string(), amount: z.int(), currency: z.string(), status: z.enum(['paid', 'failed', 'pending']) }).parse(parse(body));
  },
};
function parse(body: string): unknown { try { return JSON.parse(body) as unknown; } catch { return null; } }
const providers = { local, paymob, tap };
export const paymentProvider = (name: string = process.env.PAYMENT_DRIVER ?? 'local'): PaymentProvider => {
  if (!Object.hasOwn(providers, name)) throw new Error(`Unknown payment driver: ${name}`);
  return providers[name as keyof typeof providers];
};
