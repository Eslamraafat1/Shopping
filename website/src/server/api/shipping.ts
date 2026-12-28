import { z } from 'zod';
import { and, desc, eq, lt, or } from 'drizzle-orm';
import { shipments } from '@/db/schema';
import { createShipmentSchema, handoverSchema, sealSchema, sizeSchema, workModeSchema } from '@/contract/shipments';
import { shipmentStates } from '@/engines/shipment-state';
import { requireCompany } from '../actor';
import { requirePhoto } from '../photos';
import { AppError } from '../errors';
import * as S from '../shipments';
import { endpoint, idParams } from './kit';
import { companyShipmentView, shipmentView } from './views';

const cursor = z.string().max(200).optional();
const decode = (c: string): { at: Date; id: string } => {
  const [at, id] = Buffer.from(c, 'base64url').toString().split('|');
  const time = new Date(at ?? '');
  if (!id || Number.isNaN(time.getTime())) throw new AppError('invalid', { field: 'cursor' });
  return { at: time, id };
};

export const shippingApi = [
  endpoint({ method: 'POST', path: '/companies/{id}/shipments', tag: 'Shipments', summary: 'Create a shipment as a draft', access: 'user_or_key', params: idParams, body: createShipmentSchema,
    handler: async (c, i) => companyShipmentView(await S.createShipment(c.db, c.actor, i.params.id, i.body, i.idempotencyKey, c.now)) }),
  endpoint({ method: 'POST', path: '/companies/{id}/quote', tag: 'Shipments', summary: 'Price and promise before creating', access: 'user_or_key', params: idParams, body: z.object({ originPointId: z.string().max(100), destinationPointId: z.string().max(100), size: sizeSchema, mode: workModeSchema.default('route'), cod: z.int().min(0).default(0), declaredValue: z.int().min(0).default(0), weightG: z.int().min(1).max(8000).default(500), deadline: z.iso.datetime({ offset: true }), pickupAddressId: z.string().max(100).optional() }), handler: (c, i) => S.quote(c.db, c.actor, i.params.id, i.body, c.now) }),
  endpoint({ method: 'GET', path: '/companies/{id}/shipments', tag: 'Shipments', summary: 'List shipments, newest first', access: 'user_or_key', params: idParams,
    query: z.object({ state: z.enum(shipmentStates).optional(), cursor, limit: z.coerce.number().int().min(1).max(100).default(25) }),
    handler: async (c, i) => {
      requireCompany(c.actor, i.params.id);
      const after = i.query.cursor ? decode(i.query.cursor) : null;
      const rows = await c.db.select().from(shipments).where(and(eq(shipments.companyId, i.params.id), i.query.state ? eq(shipments.state, i.query.state) : undefined,
        after ? or(lt(shipments.createdAt, after.at), and(eq(shipments.createdAt, after.at), lt(shipments.id, after.id))) : undefined))
        .orderBy(desc(shipments.createdAt), desc(shipments.id)).limit(i.query.limit + 1);
      const page = rows.slice(0, i.query.limit), last = page.at(-1);
      return { items: page.map(companyShipmentView), nextCursor: rows.length > i.query.limit && last ? Buffer.from(`${last.createdAt.toISOString()}|${last.id}`).toString('base64url') : null };
    } }),
  endpoint({ method: 'GET', path: '/shipments/{id}', tag: 'Shipments', summary: 'Read one shipment', access: 'user_or_key', params: idParams,
    handler: async (c, i) => { const s = await S.getShipment(c.db, c.actor, i.params.id); return S.seesPrice(c.actor, s) ? companyShipmentView(s) : shipmentView(s); } }),
  endpoint({ method: 'POST', path: '/shipments/{id}/confirm', tag: 'Shipments', summary: 'Confirm a draft and look for a carrier', access: 'user_or_key', params: idParams,
    handler: async (c, i) => companyShipmentView(await S.confirmShipment(c.db, c.actor, i.params.id, c.now)) }),
  endpoint({ method: 'POST', path: '/shipments/{id}/cancel', tag: 'Shipments', summary: 'Cancel before pickup', access: 'user_or_key', params: idParams,
    handler: async (c, i) => companyShipmentView(await S.cancelShipment(c.db, c.actor, i.params.id)) }),
  endpoint({ method: 'POST', path: '/shipments/{id}/seal', tag: 'Custody', summary: 'Record the photo and the numbered seal', access: 'user_or_key', params: idParams, body: sealSchema,
    handler: async (c, i) => shipmentView(await (async () => { await requirePhoto(i.body.photoKey, c.actor); return S.sealShipment(c.db, c.actor, i.params.id, i.body, c.now); })()) }),
  endpoint({ method: 'POST', path: '/shipments/{id}/handover', tag: 'Custody', summary: 'Pass the parcel to the next party', access: 'user_or_key', params: idParams, body: handoverSchema,
    handler: async (c, i) => shipmentView(await S.recordHandover(c.db, c.actor, i.params.id, i.body, c.now)) }),
  endpoint({ method: 'GET', path: '/shipments/{id}/code', tag: 'Custody', summary: 'The code this party shows at the next handover', access: 'user_or_key', params: idParams,
    handler: async (c, i) => ({ step: await S.codeToShow(c.db, c.actor, i.params.id) }) }),
  endpoint({ method: 'POST', path: '/shipments/{id}/failed-handover', tag: 'Custody', summary: 'Record that nobody received the parcel', access: 'user', params: idParams,
    body: z.object({ reason: z.enum(['no_answer', 'refused', 'wrong_place', 'cash_not_ready']) }),
    handler: async (c, i) => shipmentView(await S.failHandover(c.db, c.actor, i.params.id, i.body.reason, i.idempotencyKey)) }),
  endpoint({ method: 'POST', path: '/shipments/{id}/reschedule', tag: 'Custody', summary: 'Try the handover again', access: 'user_or_key', params: idParams, body: z.object({ deadline: z.iso.datetime({ offset: true }) }),
    handler: async (c, i) => shipmentView(await S.rescheduleHandover(c.db, c.actor, i.params.id, new Date(i.body.deadline), c.now)) }),
  endpoint({ method: 'POST', path: '/shipments/{id}/return', tag: 'Custody', summary: 'Send the parcel back to the sender', access: 'user_or_key', params: idParams,
    handler: async (c, i) => shipmentView(await S.startReturn(c.db, c.actor, i.params.id)) }),
  endpoint({ method: 'POST', path: '/shipments/{id}/incidents', tag: 'Safety', summary: 'Report a problem with a parcel', access: 'user', params: idParams,
    body: z.object({ kind: z.enum(['unsafe_contents', 'seal_broken', 'lost', 'damaged', 'personal_safety', 'no_show', 'other']), details: z.string().trim().min(3).max(1000) }),
    handler: async (c, i) => ({ id: await S.reportIncident(c.db, c.actor, i.params.id, i.body.kind, i.body.details, i.idempotencyKey) }) }),
  endpoint({ method: 'POST', path: '/incidents/{id}/resolve', tag: 'Safety', summary: 'Close an incident and release or return the parcel', access: 'user', params: idParams,
    body: z.object({ resolution: z.string().trim().min(5).max(1000), outcome: z.enum(['continue', 'return']), reportConfirmed: z.boolean().optional(), atFault: z.boolean().optional() }),
    handler: async (c, i) => { const s = await S.resolveIncident(c.db, c.actor, i.params.id, i.body.resolution, i.body.outcome, c.now, i.body); return { shipment: s && shipmentView(s) }; } }),
  endpoint({ method: 'GET', path: '/offers', tag: 'Offers', summary: 'Open offers for the signed-in commuter', access: 'user', handler: async (c) => ({ items: await S.myOffers(c.db, c.actor, c.now) }) }),
  endpoint({ method: 'POST', path: '/offers/{id}/accept', tag: 'Offers', summary: 'Accept an offer; only one person can win it', access: 'user', params: idParams,
    handler: async (c, i) => shipmentView(await S.acceptOffer(c.db, c.actor, i.params.id, c.now)) }),
  endpoint({ method: 'POST', path: '/offers/{id}/refuse', tag: 'Offers', summary: 'Refuse, with no penalty, until the parcel is in hand', access: 'user', params: idParams,
    handler: async (c, i) => { await S.refuseOffer(c.db, c.actor, i.params.id, c.now); return { ok: true }; } }),
  endpoint({ method: 'POST', path: '/cash/deposits', tag: 'Money', summary: 'Confirm that collected cash has arrived', access: 'user', idempotent: true, body: z.object({ shipmentIds: z.array(z.string()).min(1).max(200) }),
    handler: async (c, i) => ({ items: (await S.depositCash(c.db, c.actor, i.body.shipmentIds, c.now)).map(shipmentView) }) }),
];
