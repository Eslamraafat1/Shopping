import { and, eq, isNull } from 'drizzle-orm';
import type { Database, Tx } from '@/db/client';
import { apiKeys, commuters, companies, companyMembers, partnerShops, users } from '@/db/schema';
import { sha256 } from './crypto';
import { AppError } from './errors';
import { requirePlan } from './plans';

export type UserActor = {
  kind: 'user'; userId: string; staff: 'support' | 'finance' | 'admin' | null; commuterId: string | null;
  companies: { id: string; role: 'owner' | 'staff' | 'carrier_manager'; kind: 'brand' | 'carrier' }[];
  pointIds: string[];
};
export type Actor = UserActor | { kind: 'api_key'; keyId: string; companyId: string; testMode: boolean } | { kind: 'system' };
type Db = Database | Tx;

export async function loadUserActor(db: Db, userId: string): Promise<UserActor> {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user || user.deletedAt || user.suspendedAt) throw new AppError('unauthenticated');
  const [commuter] = await db.select({ id: commuters.id }).from(commuters).where(eq(commuters.userId, userId));
  const memberships = await db.select({ id: companyMembers.companyId, role: companyMembers.role, kind: companies.kind })
    .from(companyMembers).innerJoin(companies, eq(companies.id, companyMembers.companyId)).where(eq(companyMembers.userId, userId));
  const shops = await db.select({ pointId: partnerShops.pointId }).from(partnerShops)
    .where(and(eq(partnerShops.operatorUserId, userId), eq(partnerShops.status, 'active')));
  return { kind: 'user', userId, staff: user.staffRole, commuterId: commuter?.id ?? null, companies: memberships, pointIds: shops.map((s) => s.pointId) };
}

export async function loadKeyActor(db: Database, raw: string): Promise<Actor> {
  const [found] = await db.select().from(apiKeys).where(and(eq(apiKeys.keyHash, sha256(raw)), isNull(apiKeys.revokedAt)));
  if (!found) throw new AppError('unauthenticated');
  // Test keys work on every plan, so a connection can be built first.
  if (!found.testMode) await requirePlan(db, found.companyId, 'api');
  await db.update(apiKeys).set({ lastUsedAt: new Date() }).where(eq(apiKeys.id, found.id));
  return { kind: 'api_key', keyId: found.id, companyId: found.companyId, testMode: found.testMode };
}

export function belongsTo(actor: Actor, companyId: string): boolean {
  if (actor.kind === 'api_key') return actor.companyId === companyId;
  return actor.kind === 'user' && actor.companies.some((c) => c.id === companyId);
}
export const isStaff = (actor: Actor, ...allowed: ('support' | 'finance' | 'admin')[]): boolean =>
  actor.kind === 'system' || (actor.kind === 'user' && actor.staff !== null && (actor.staff === 'admin' || allowed.includes(actor.staff)));

/** Another tenant's record is "not found", so its existence is not revealed. */
export function requireCompany(actor: Actor, companyId: string): void {
  if (!belongsTo(actor, companyId)) throw new AppError('not_found');
}
export function requireStaff(actor: Actor, ...allowed: ('support' | 'finance' | 'admin')[]): void {
  if (!isStaff(actor, ...allowed)) throw new AppError('forbidden');
}
export function requireCommuter(actor: Actor): string {
  if (actor.kind !== 'user' || !actor.commuterId) throw new AppError('forbidden');
  return actor.commuterId;
}
