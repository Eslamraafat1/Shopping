import { createHmac } from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import type { Database } from '@/db/client';
import { areas, points, storeConnections, storeOrders } from '@/db/schema';
import { categories } from '@/contract/shipments';
import { toE164 } from '@/engines/phone';
import { requireCompany, type Actor } from './actor';
import { requireOwner } from './company';
import { safeEqual, seal, unseal } from './crypto';
import { AppError } from './errors';
import { allows, planOf, requirePlan } from './plans';
import { createShipment } from './shipments';

type Order = { externalId: string; number: string; total: number; paid: boolean; firstName: string; phone: string; city: string; items: { name: string; quantity: number }[]; grams: number };
const contact = z.object({ first_name: z.string().nullish(), phone: z.string().nullish(), city: z.string().nullish(), address1: z.string().nullish(), address_1: z.string().nullish() }).nullish();
const cents = (v: string): number => Math.round(Number(v) * 100);
const shopify = z.object({ id: z.number(), name: z.string(), total_price: z.string(), financial_status: z.string().nullish(), total_weight: z.number().nullish(), shipping_address: contact, billing_address: contact, line_items: z.array(z.object({ title: z.string(), quantity: z.number() })) })
  .transform((o): Order => { const a = o.shipping_address ?? o.billing_address; return { externalId: String(o.id), number: o.name, total: cents(o.total_price), paid: o.financial_status === 'paid', firstName: a?.first_name ?? '', phone: a?.phone ?? '', city: `${a?.city ?? ''} ${a?.address1 ?? ''}`, items: o.line_items.map((l) => ({ name: l.title, quantity: l.quantity })), grams: o.total_weight ?? 0 }; });
const woo = z.object({ id: z.number(), number: z.string(), total: z.string(), payment_method: z.string(), shipping: contact, billing: contact, line_items: z.array(z.object({ name: z.string(), quantity: z.number() })) })
  .transform((o): Order => { const a = o.shipping?.city ? o.shipping : o.billing; return { externalId: String(o.id), number: o.number, total: cents(o.total), paid: o.payment_method !== 'cod', firstName: a?.first_name ?? '', phone: a?.phone || o.billing?.phone || '', city: `${a?.city ?? ''} ${a?.address_1 ?? ''}`, items: o.line_items.map((l) => ({ name: l.name, quantity: l.quantity })), grams: 0 }; });

export async function connectStore(db: Database, actor: Actor, companyId: string, i: { kind: 'shopify' | 'woocommerce'; shopDomain: string; secret: string; originPointId: string; category: (typeof categories)[number] }) {
  requireOwner(actor, companyId);
  await requirePlan(db, companyId, 'api');
  const [p] = await db.select({ id: points.id }).from(points).where(eq(points.id, i.originPointId));
  if (!p) throw new AppError('invalid', { field: 'originPointId' });
  const id = crypto.randomUUID();
  await db.insert(storeConnections).values({ id, companyId, kind: i.kind, shopDomain: i.shopDomain.toLowerCase(), originPointId: i.originPointId, category: i.category, secretCipher: seal(i.secret, `store:${id}`) });
  return { id, webhookPath: `/api/hooks/stores/${id}` };
}
export async function listStores(db: Database, actor: Actor, companyId: string) {
  requireCompany(actor, companyId);
  const [connections, orders] = await Promise.all([
    db.select({ id: storeConnections.id, kind: storeConnections.kind, shopDomain: storeConnections.shopDomain, active: storeConnections.active }).from(storeConnections).where(eq(storeConnections.companyId, companyId)),
    db.select().from(storeOrders).where(eq(storeOrders.companyId, companyId)).orderBy(desc(storeOrders.createdAt)).limit(100),
  ]);
  return { connections, orders };
}

const plain = (s: string): string => s.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Turns a shop's order into a draft shipment. A shop repeats its messages, so each order counts once. */
export async function receiveOrder(db: Database, connectionId: string, headers: Headers, body: string, now = Date.now()): Promise<{ status: string }> {
  const [c] = await db.select().from(storeConnections).where(and(eq(storeConnections.id, connectionId), eq(storeConnections.active, true)));
  if (!c) throw new AppError('not_found');
  const signature = createHmac('sha256', unseal(c.secretCipher, `store:${c.id}`)).update(body).digest('base64');
  if (!safeEqual(headers.get(c.kind === 'shopify' ? 'x-shopify-hmac-sha256' : 'x-wc-webhook-signature') ?? '', signature)) throw new AppError('unauthenticated');
  const topic = headers.get(c.kind === 'shopify' ? 'x-shopify-topic' : 'x-wc-webhook-topic');
  if (topic !== (c.kind === 'shopify' ? 'orders/create' : 'order.created')) return { status: 'ignored' };
  const o = (c.kind === 'shopify' ? shopify : woo).parse(JSON.parse(body));
  const [mine] = await db.insert(storeOrders).values({ connectionId: c.id, companyId: c.companyId, externalId: o.externalId, number: o.number, status: 'needs_attention', problem: 'processing' }).onConflictDoNothing().returning();
  if (!mine) return { status: 'duplicate' };
  const finish = async (problem: string | null, shipmentId: string | null = null) => { await db.update(storeOrders).set({ problem, shipmentId, status: problem ? 'needs_attention' : 'drafted' }).where(eq(storeOrders.id, mine.id)); return { status: problem ? 'needs_attention' : 'drafted' }; };
  if (!allows(await planOf(db, c.companyId, now), 'api')) return finish('plan_required');
  // A buyer types an area in words. If it is not clearly one of ours, a person chooses.
  const where = ` ${plain(o.city)} `;
  const all = await db.select({ id: points.id, kind: points.kind, ar: areas.nameAr, en: areas.nameEn }).from(points).innerJoin(areas, eq(areas.id, points.areaId)).where(eq(points.active, true));
  const found = all.filter((p) => [p.ar, p.en].some((n) => where.includes(` ${plain(n)} `)));
  if (new Set(found.map((f) => f.en)).size !== 1) return finish('area_not_recognised');
  const to = found.find((f) => f.kind === 'partner_shop') ?? found[0]!;
  if (!toE164(o.phone, 'EG')) return finish('phone_not_valid');
  const count = o.items.reduce((n, l) => n + l.quantity, 0);
  try {
    const s = await createShipment(db, { kind: 'api_key', keyId: c.id, companyId: c.companyId, testMode: false }, c.companyId, { reference: o.number, category: c.category as (typeof categories)[number], description: o.items.map((l) => `${l.quantity} × ${l.name}`).join(', ').slice(0, 200) || o.number,
      size: count <= 1 ? 'S' : count <= 3 ? 'M' : 'L', weightG: Math.min(8000, Math.max(100, o.grams || count * 400)), declaredValue: o.total, cod: o.paid ? 0 : o.total, originPointId: c.originPointId, destinationPointId: to.id, recipientFirstName: (o.firstName || '—').slice(0, 40), recipientPhone: o.phone, deadline: new Date(now + 2 * 86_400_000).toISOString() }, `store:${c.id}:${o.externalId}`, now);
    return await finish(null, s.id);
  } catch (e) {
    if (e instanceof AppError || e instanceof z.ZodError) return finish(e instanceof z.ZodError ? 'invalid' : [e.code, (e.details as { field?: string } | undefined)?.field].filter(Boolean).join(':'));
    await db.delete(storeOrders).where(eq(storeOrders.id, mine.id));
    throw e;
  }
}
