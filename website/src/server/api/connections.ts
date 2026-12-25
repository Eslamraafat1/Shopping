import { z } from 'zod';
import { eq, inArray } from 'drizzle-orm';
import { categories } from '@/contract/shipments';
import { commuters, shipmentLegs, shipments, users } from '@/db/schema';
import { connectCall } from '../adapters/messaging';
import { unseal } from '../crypto';
import { AppError } from '../errors';
import { startPayment } from '../payments';
import { requireUser } from '../people';
import { hit } from '../rate-limit';
import { connectStore, listStores } from '../stores';
import { endpoint, idParams } from './kit';

export const connectionsApi = [
  endpoint({ method: 'GET', path: '/companies/{id}/stores', tag: 'Developers', summary: 'Connected shops and their orders', access: 'user_or_key', params: idParams, handler: (c, i) => listStores(c.db, c.actor, i.params.id) }),
  endpoint({ method: 'POST', path: '/companies/{id}/stores', tag: 'Developers', summary: 'Connect Shopify or WooCommerce', access: 'user', params: idParams, body: z.object({ kind: z.enum(['shopify', 'woocommerce']), shopDomain: z.string().trim().min(3).max(120), secret: z.string().min(8).max(300), originPointId: z.string().max(100), category: z.enum(categories) }), handler: (c, i) => connectStore(c.db, c.actor, i.params.id, i.body) }),
  endpoint({ method: 'POST', path: '/companies/{id}/payments', tag: 'Money', summary: 'Pay for a plan or top up; returns the checkout page', access: 'user', idempotent: true, params: idParams,
    body: z.discriminatedUnion('purpose', [z.object({ purpose: z.literal('subscription'), planId: z.string().max(60) }), z.object({ purpose: z.literal('top_up'), amount: z.int().min(1000).max(100_000_000) })]), handler: (c, i) => startPayment(c.db, c.actor, i.params.id, i.body, i.idempotencyKey!, process.env.APP_URL ?? 'http://localhost:4310') }),
  endpoint({ method: 'POST', path: '/shipments/{id}/call', tag: 'Messages', summary: 'Call the recipient without either side seeing a number', access: 'user', params: idParams, handler: async (c, i) => {
    const u = requireUser(c.actor);
    const [s] = await c.db.select().from(shipments).where(eq(shipments.id, i.params.id));
    const legs = s ? await c.db.select().from(shipmentLegs).where(eq(shipmentLegs.shipmentId, s.id)) : [];
    if (!s || !u.commuterId || !legs.some((l) => l.commuterId === u.commuterId && l.status === 'carrying')) throw new AppError('not_found');
    await hit(c.db, `call:${s.id}`, 4, 3_600_000, c.now);
    const [me] = await c.db.select({ phone: users.phoneNumber }).from(users).innerJoin(commuters, eq(commuters.userId, users.id)).where(inArray(commuters.id, [u.commuterId]));
    if (!me?.phone) throw new AppError('invalid', { reason: 'no_phone' });
    await connectCall(me.phone, unseal(s.recipientPhoneCipher, `shipment-phone:${s.id}`));
    return { ok: true };
  } }),
];
