import { and, asc, eq, inArray, lt, lte, sql } from 'drizzle-orm';
import type { Database } from '@/db/client';
import { drafts, idempotencyKeys, jobRuns, matchOffers, otpCodes, rateLimits, shipmentLegs, shipments } from '@/db/schema';
import { MINUTE } from '@/engines/time';
import { invoiceMonth, refreshReliability } from './growth';
import { deleteExpiredIdentity } from './people';
import { pushDue, tellRecipient } from './push';
import { endPlans } from './plans';
import { deleteExpiredPapers } from './papers';
import { forgetRecipients } from './retention';
import { closeOffers, dispatch, messageRecipients, noShows, overflowDue, stageDue } from './shipments';
import { markLateCash } from './trust';
import { planTripInstances } from './trips';
import { deliverWebhooks } from './webhooks';

/** Each job does the same thing whether it runs once or ten times. */
export const jobs = {
  'plan-trips': { every: 60, run: async (db: Database, now: number) => ({ planned: await planTripInstances(db, now) }) },
  'expire-offers': { every: 1, run: async (db: Database, now: number) => {
    return { expired: await db.transaction((tx) => closeOffers(tx, lte(matchOffers.expiresAt, new Date(now)))) };
  } },
  'match': { every: 1, run: async (db: Database, now: number) => {
    // Parcels nobody has been asked about, soonest deadline first.
    const waiting = await db.selectDistinct({ id: shipments.id, deadline: shipments.deadline }).from(shipments).leftJoin(shipmentLegs, eq(shipmentLegs.shipmentId, shipments.id))
      .where(and(inArray(shipments.state, ['matching', 'in_transit', 'ready_for_handover']), sql`(${shipmentLegs.status} = 'open' or (${shipmentLegs.id} is null and ${shipments.state} = 'matching'))`)).orderBy(asc(shipments.deadline)).limit(100);
    let offers = 0;
    for (const s of waiting) offers += await dispatch(db, s.id, now);
    // The next people in a company's own order, and then parcels that open to everyone.
    for (const id of await stageDue(db, now)) offers += await dispatch(db, id, now);
    for (const id of await overflowDue(db, now)) offers += await dispatch(db, id, now);
    return { parcels: waiting.length, offers };
  } },
  'webhooks': { every: 1, run: (db: Database, now: number) => deliverWebhooks(db, now) },
  'push': { every: 1, run: (db: Database, now: number) => pushDue(db, now) },
  'recipients': { every: 1, run: async (db: Database, now: number) => ({ sent: await messageRecipients(db, (m) => tellRecipient(db, m), now) }) },
  'trust': { every: 5, run: async (db: Database, now: number) => ({ noShows: await noShows(db, now), lateCash: await markLateCash(db, now) }) },
  'plans': { every: 60, run: async (db: Database, now: number) => ({ ended: await endPlans(db, now) }) },
  'invoices': { every: 24 * 60, run: async (db: Database, now: number) => ({ invoices: await invoiceMonth(db, now) }) },
  'reliability': { every: 60, run: async (db: Database) => ({ updated: await refreshReliability(db) }) },
  'clean': { every: 60, run: async (db: Database, now: number) => {
    const old = new Date(now);
    await db.delete(otpCodes).where(lt(otpCodes.expiresAt, old));
    await db.delete(rateLimits).where(lt(rateLimits.resetsAt, old));
    await db.delete(drafts).where(lt(drafts.expiresAt, old));
    await db.delete(idempotencyKeys).where(lt(idempotencyKeys.createdAt, new Date(now - 7 * 24 * 60 * MINUTE)));
    const identity = await deleteExpiredIdentity(db, now), papers = await deleteExpiredPapers(db, now), recipients = await forgetRecipients(db, now);
    await db.delete(jobRuns).where(lt(jobRuns.createdAt, new Date(now - 7 * 24 * 60 * MINUTE)));
    return { identityDocumentsDeleted: identity, companyPapersDeleted: papers, parcelsForgotten: recipients };
  } },
} as const;
export type JobName = keyof typeof jobs;

/** Runs a job once per time slot, however many schedulers call it. */
export async function runJob(db: Database, name: JobName, now = Date.now(), slot = String(Math.floor(now / (jobs[name].every * MINUTE)))): Promise<unknown> {
  const [mine] = await db.insert(jobRuns).values({ job: name, slot }).onConflictDoNothing().returning();
  if (!mine) return { skipped: true };
  try {
    const result = await jobs[name].run(db, now);
    await db.update(jobRuns).set({ finishedAt: new Date() }).where(eq(jobRuns.id, mine.id));
    return result;
  } catch (error) {
    await db.update(jobRuns).set({ error: error instanceof Error ? error.message : 'failed' }).where(eq(jobRuns.id, mine.id));
    throw error;
  }
}

const connected = (name: string): boolean => !['', 'console'].includes(process.env[name] ?? '');
const pause = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
let lastLook = 0;
/**
 * For a host without an every-minute scheduler (JOBS_AFTER_REQUESTS=1): the work a request causes is done right after its answer.
 * A change looks for people and sends notices within seconds. Reading does the same once a minute, which also closes offers that ran out.
 */
export async function keepUp(db: Database, changed: boolean, now = Date.now()): Promise<string[]> {
  if (!changed && now - lastLook < MINUTE) return [];
  lastLook = now;
  // Slots of five seconds. A change that arrives in a used slot waits for the next one, so it is never missed.
  let slot = `soon-${Math.floor(now / 5000)}`;
  if (changed) { const [used] = await db.select({ id: jobRuns.id }).from(jobRuns).where(and(eq(jobRuns.job, 'match'), eq(jobRuns.slot, slot))).limit(1); if (used) { await pause(5000 - (now % 5000)); slot = `soon-${Math.floor(now / 5000) + 1}`; } }
  const done: string[] = [], at = (): number => Math.max(now, Date.now());
  for (const name of ['expire-offers', 'match', ...(connected('PUSH_DRIVER') ? ['push' as const] : []), ...(connected('WHATSAPP_DRIVER') ? ['recipients' as const] : [])] as const) {
    try { const r = await runJob(db, name, at(), slot); if (!(r as { skipped?: boolean }).skipped) done.push(name); } catch (e) { console.error(`[jobs] ${name}: ${e instanceof Error ? e.message : 'failed'}`); }
  }
  for (const name of ['webhooks', 'trust'] as const) { try { await runJob(db, name, at()); } catch (e) { console.error(`[jobs] ${name}: ${e instanceof Error ? e.message : 'failed'}`); } }
  return done;
}
