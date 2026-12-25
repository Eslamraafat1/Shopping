import { createHmac } from 'node:crypto';
import { and, asc, eq, lte } from 'drizzle-orm';
import type { Database } from '@/db/client';
import { webhookDeliveries, webhooks } from '@/db/schema';
import { safeEqual, unseal } from './crypto';
import { postOutbound } from './net';

const MAX_ATTEMPTS = 8;
/** 1, 4, 16, 64 minutes and so on, up to a day. */
const backoff = (attempt: number): number => Math.min(24 * 60, 4 ** (attempt - 1)) * 60_000;

export const sign = (secret: string, timestamp: number, body: string): string => createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
/** The check a receiver should run; the developer page shows the same steps. */
export function verifySignature(secret: string, header: string, body: string, now: number, toleranceMs = 300_000): boolean {
  const m = /^t=(\d+),v1=([0-9a-f]{64})$/.exec(header);
  return m !== null && Math.abs(now - Number(m[1])) <= toleranceMs && safeEqual(m[2]!, sign(secret, Number(m[1]), body));
}

export async function deliverWebhooks(db: Database, now = Date.now(), limit = 50): Promise<{ delivered: number; failed: number }> {
  const due = await db.select({ d: webhookDeliveries, w: webhooks }).from(webhookDeliveries).innerJoin(webhooks, eq(webhooks.id, webhookDeliveries.webhookId))
    .where(and(eq(webhookDeliveries.status, 'pending'), lte(webhookDeliveries.nextAttemptAt, new Date(now)), eq(webhooks.active, true))).orderBy(asc(webhookDeliveries.nextAttemptAt)).limit(limit);
  const out = { delivered: 0, failed: 0 };
  const send = async ({ d, w }: (typeof due)[number]): Promise<void> => {
    // The claim moves the next attempt forward, so two runners cannot send the same event.
    const attempts = d.attempts + 1;
    const [claim] = await db.update(webhookDeliveries).set({ attempts, nextAttemptAt: new Date(now + backoff(attempts)) })
      .where(and(eq(webhookDeliveries.id, d.id), eq(webhookDeliveries.attempts, d.attempts), eq(webhookDeliveries.status, 'pending'))).returning({ id: webhookDeliveries.id });
    if (!claim) return;
    let status: number | null = null;
    try {
      const body = JSON.stringify({ id: d.id, createdAt: d.createdAt, ...d.payload });
      status = await postOutbound(w.url, body, { 'content-type': 'application/json', 'belmarra-signature': `t=${now},v1=${sign(unseal(w.secretCipher, `webhook:${w.id}`), now, body)}`, 'belmarra-delivery': d.id });
    } catch { /* unreachable: retried below */ }
    const ok = status !== null && status >= 200 && status < 300;
    out[ok ? 'delivered' : 'failed']++;
    if (ok || attempts >= MAX_ATTEMPTS) await db.update(webhookDeliveries).set({ status: ok ? 'delivered' : 'failed', responseStatus: status }).where(eq(webhookDeliveries.id, d.id));
    else await db.update(webhookDeliveries).set({ responseStatus: status }).where(eq(webhookDeliveries.id, d.id));
  };
  const queue = [...due];
  await Promise.all([0, 1, 2, 3].map(async () => { for (let next = queue.shift(); next; next = queue.shift()) await send(next); }));
  return out;
}
