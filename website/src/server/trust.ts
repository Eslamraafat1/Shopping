import { and, eq, inArray, lt } from 'drizzle-orm';
import type { Database, Tx } from '@/db/client';
import { codCollections, commuters, notifications, trustEvents } from '@/db/schema';
import { HOUR } from '@/engines/time';
import { trustReasons, type TrustReason } from '@/engines/trust';
import { limits } from './limits';

/** Writes one entry. Anything that costs points also tells the person, who can appeal it. */
export async function addTrust(tx: Database | Tx, commuterId: string, reason: TrustReason, shipmentId: string): Promise<boolean> {
  const [made] = await tx.insert(trustEvents).values({ commuterId, shipmentId, reason }).onConflictDoNothing().returning({ id: trustEvents.id });
  if (!made) return false;
  if (trustReasons[reason] < 0) {
    const [c] = await tx.select({ userId: commuters.userId }).from(commuters).where(eq(commuters.id, commuterId));
    await tx.insert(notifications).values({ userId: c!.userId, kind: 'trust_lowered', data: { reason } });
  }
  return true;
}
export const cashIsLate = (collectedAt: Date, now: number): boolean => now - collectedAt.getTime() > limits.cashHours() * HOUR;
/** Collected cash that is still out after the agreed time counts once against whoever holds it. */
export async function markLateCash(db: Database, now = Date.now()): Promise<number> {
  const late = await db.select({ commuterId: codCollections.commuterId, shipmentId: codCollections.shipmentId }).from(codCollections)
    .innerJoin(commuters, eq(commuters.id, codCollections.commuterId))
    .where(and(eq(codCollections.status, 'held'), lt(codCollections.collectedAt, new Date(now - limits.cashHours() * HOUR))));
  if (late.length === 0) return 0;
  const known = new Set((await db.select({ id: trustEvents.shipmentId }).from(trustEvents).where(and(eq(trustEvents.reason, 'cash_overdue'), inArray(trustEvents.shipmentId, late.map((l) => l.shipmentId))))).map((x) => x.id));
  let n = 0;
  for (const l of late) if (!known.has(l.shipmentId) && await db.transaction((tx) => addTrust(tx, l.commuterId!, 'cash_overdue', l.shipmentId))) n++;
  return n;
}
