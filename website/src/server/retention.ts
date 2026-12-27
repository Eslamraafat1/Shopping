import { and, eq, inArray, isNotNull, isNull, lte, or, sql } from 'drizzle-orm';
import type { Database } from '@/db/client';
import { claims, conversations, custodyRecords, disputes, incidents, liveShares, messages, notifications, ratings, seals, shipmentEvents, shipments } from '@/db/schema';
import { HOUR } from '@/engines/time';
import { store } from './adapters/storage';
import { limits } from './limits';

const GONE = '—', DAY = 24 * HOUR, finished = ['settled', 'returned', 'cancelled'] as const;
/**
 * A finished parcel keeps its money, times and places, and stops naming anyone. Photos go first and rows after,
 * so a crash in between is finished by the next run. An open claim, dispute or incident still needs its evidence, so it waits.
 */
export async function forgetRecipients(db: Database, now = Date.now(), limit = 200): Promise<number> {
  const before = new Date(now - limits.recipientDays() * DAY);
  const ended = sql`coalesce((select max(e.created_at) from ${shipmentEvents} e where e.shipment_id = ${shipments.id}), ${shipments.createdAt})`;
  // A draft nobody confirmed is not an order any more.
  await db.transaction(async (tx) => {
    const old = await tx.update(shipments).set({ state: 'cancelled' }).where(and(eq(shipments.state, 'draft'), lte(shipments.createdAt, before))).returning({ id: shipments.id, companyId: shipments.companyId });
    if (old.length > 0) await tx.insert(shipmentEvents).values(old.map((s) => ({ shipmentId: s.id, companyId: s.companyId, fromState: 'draft' as const, toState: 'cancelled' as const, actorKind: 'system' as const, data: { reason: 'old_draft' }, at: before })));
  });
  const due = await db.select({ id: shipments.id }).from(shipments).where(and(inArray(shipments.state, [...finished]), isNull(shipments.personalDataRemovedAt), sql`${ended} <= ${before.toISOString()}::timestamptz`,
    sql`not exists (select 1 from ${claims} c where c.shipment_id = ${shipments.id} and c.status = 'open')`,
    sql`not exists (select 1 from ${disputes} d where d.shipment_id = ${shipments.id} and d.status <> 'closed')`,
    sql`not exists (select 1 from ${incidents} i where i.shipment_id = ${shipments.id} and i.status <> 'resolved')`)).limit(limit);
  for (const { id } of due) {
    const [a, b] = await Promise.all([
      db.select({ key: seals.photoKey }).from(seals).where(and(eq(seals.shipmentId, id), isNotNull(seals.photoKey))),
      db.select({ key: custodyRecords.photoKey }).from(custodyRecords).where(and(eq(custodyRecords.shipmentId, id), isNotNull(custodyRecords.photoKey))),
    ]);
    for (const { key } of [...a, ...b]) await store().remove(key!);
    await db.transaction(async (tx) => {
      await tx.update(seals).set({ photoKey: null }).where(eq(seals.shipmentId, id));
      await tx.update(custodyRecords).set({ lat: null, lng: null, photoKey: null }).where(eq(custodyRecords.shipmentId, id));
      const talks = tx.select({ id: conversations.id }).from(conversations).where(eq(conversations.shipmentId, id));
      await tx.delete(messages).where(inArray(messages.conversationId, talks));
      await tx.update(incidents).set({ details: null, resolution: null, signals: [] }).where(eq(incidents.shipmentId, id));
      await tx.update(disputes).set({ subject: GONE, outcome: null }).where(eq(disputes.shipmentId, id));
      await tx.update(claims).set({ reason: GONE }).where(eq(claims.shipmentId, id));
      await tx.update(ratings).set({ comment: null }).where(eq(ratings.shipmentId, id));
      await tx.update(shipments).set({ recipientFirstName: GONE, recipientPhoneCipher: '', recipientPhoneHash: '', handoverCodeCipher: '', personalDataRemovedAt: new Date(now) }).where(eq(shipments.id, id));
    });
  }
  // The rest of what people wrote or were sent: safety reports with no parcel, old notices and ended share links.
  await db.update(incidents).set({ details: null, resolution: null }).where(and(isNull(incidents.shipmentId), eq(incidents.status, 'resolved'), lte(incidents.resolvedAt, before), or(isNotNull(incidents.details), isNotNull(incidents.resolution))));
  await db.delete(notifications).where(lte(notifications.createdAt, before));
  await db.delete(liveShares).where(lte(liveShares.expiresAt, new Date(now - 7 * DAY)));
  return due.length;
}
