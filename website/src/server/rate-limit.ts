import { sql } from 'drizzle-orm';
import type { Database } from '@/db/client';
import { rateLimits } from '@/db/schema';
import { AppError } from './errors';

/** A fixed window kept in the database, so it holds across processes. */
export async function hit(db: Database, key: string, limit: number, windowMs: number, now = Date.now()): Promise<void> {
  const at = new Date(now), resetsAt = new Date(now + windowMs);
  const [row] = await db.insert(rateLimits).values({ key, count: 1, resetsAt }).onConflictDoUpdate({
    target: rateLimits.key,
    set: {
      count: sql`case when ${rateLimits.resetsAt} <= ${at.toISOString()}::timestamptz then 1 else ${rateLimits.count} + 1 end`,
      resetsAt: sql`case when ${rateLimits.resetsAt} <= ${at.toISOString()}::timestamptz then ${resetsAt.toISOString()}::timestamptz else ${rateLimits.resetsAt} end`,
    },
  }).returning();
  if (row && row.count > limit) throw new AppError('too_many_requests', { retryAt: row.resetsAt.toISOString() });
}
