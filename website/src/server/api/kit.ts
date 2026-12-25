import { z } from 'zod';
import { and, eq, isNull } from 'drizzle-orm';
import type { Database } from '@/db/client';
import { idempotencyKeys } from '@/db/schema';
import type { Actor } from '../actor';
import { sha256 } from '../crypto';
import { AppError, type ErrorCode } from '../errors';

export type Access = 'public' | 'user' | 'user_or_key';
export type Context = { db: Database; actor: Actor | null; now: number; ip: string };
type Input<P, Q, B> = { params: P; query: Q; body: B; idempotencyKey?: string };
export type Endpoint = {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  path: string; summary: string; tag: string; access: Access;
  params?: z.ZodType; query?: z.ZodType; body?: z.ZodType;
  /** Requires an Idempotency-Key and stores the answer, so a retry never repeats the action. */
  idempotent?: boolean;
  handler: (ctx: Context & { actor: Actor }, input: Input<never, never, never>) => Promise<unknown>;
};

/** Keeps each handler's types tied to its own schemas. */
export function endpoint<P extends z.ZodType = z.ZodType<Record<string, never>>, Q extends z.ZodType = z.ZodType<Record<string, never>>, B extends z.ZodType = z.ZodType<undefined>>(
  e: Omit<Endpoint, 'handler' | 'params' | 'query' | 'body'> & { params?: P; query?: Q; body?: B;
    handler: (ctx: Context & { actor: Actor }, input: Input<z.output<P>, z.output<Q>, z.output<B>>) => Promise<unknown> },
): Endpoint { return e as unknown as Endpoint; }

export const idParams = z.object({ id: z.string().min(1).max(100) });

export function match(pattern: string, path: string): Record<string, string> | null {
  const a = pattern.split('/'), b = path.split('/');
  if (a.length !== b.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    const m = /^\{(\w+)\}$/.exec(a[i]!);
    if (m) { if (!b[i]) return null; params[m[1]!] = decodeURIComponent(b[i]!); } else if (a[i] !== b[i]) return null;
  }
  return params;
}

const headers = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
export const json = (body: unknown, status = 200): Response => Response.json(body, { status, headers });
export function failure(error: unknown): Response {
  if (error instanceof AppError) {
    return json({ error: { code: error.code, ...(error.details ? { details: error.details } : {}) } }, error.status);
  }
  if (error instanceof z.ZodError) {
    return json({ error: { code: 'invalid' satisfies ErrorCode, details: error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) } }, 422);
  }
  console.error('[api]', error);
  return json({ error: { code: 'internal' satisfies ErrorCode } }, 500);
}

/** Claims the key first. A crash leaves the claim open, and a retry then reports a conflict instead of acting twice. */
export async function once(db: Database, scope: string, key: string, request: string, run: () => Promise<unknown>): Promise<unknown> {
  const requestHash = sha256(request);
  const where = and(eq(idempotencyKeys.scope, scope), eq(idempotencyKeys.key, key));
  const [claimed] = await db.insert(idempotencyKeys).values({ scope, key, requestHash }).onConflictDoNothing().returning();
  if (!claimed) {
    const [old] = await db.select().from(idempotencyKeys).where(where);
    if (!old || old.requestHash !== requestHash || old.status === null) throw new AppError('conflict', { reason: 'idempotency_key' });
    return old.response;
  }
  try {
    const response = JSON.parse(JSON.stringify((await run()) ?? null)) as unknown;
    await db.update(idempotencyKeys).set({ status: 200, response }).where(where);
    return response;
  } catch (error) {
    // Nothing was committed, so the same key may be used again.
    await db.delete(idempotencyKeys).where(and(where, isNull(idempotencyKeys.status)));
    throw error;
  }
}
