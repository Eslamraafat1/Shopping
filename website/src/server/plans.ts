import { and, desc, eq, gt, inArray, isNull, lte, or, sql } from 'drizzle-orm';
import type { Database, Tx } from '@/db/client';
import { companies, companyMembers, notifications, plans, subscriptions } from '@/db/schema';
import { AppError } from './errors';

type Db = Database | Tx;
/** What a plan can open, and the names of the plan features that open it. Everything else is in every plan. */
const opens = {
  network: ['private_network', 'overflow'],
  branding: ['branded_tracking', 'white_label'],
  capacity: ['overflow'],
  forecast: ['forecast'],
  api: ['api'],
} as const;
export type Ability = keyof typeof opens;
export type Plan = { id: string | null; nameAr: string; nameEn: string; features: string[]; discountBp: number; endsAt: Date | null };

/** The plan that counts right now. A paid month that has run out is over, whether or not a job has marked it yet. */
export async function planOf(db: Db, companyId: string, now = Date.now()): Promise<Plan> {
  const [paid] = await db.select({ p: plans, endsAt: subscriptions.renewsAt }).from(subscriptions).innerJoin(plans, eq(plans.id, subscriptions.planId))
    .where(and(eq(subscriptions.companyId, companyId), inArray(subscriptions.status, ['active', 'trial']), or(isNull(subscriptions.renewsAt), gt(subscriptions.renewsAt, new Date(now)))))
    .orderBy(desc(plans.monthlyPrice), desc(subscriptions.createdAt)).limit(1);
  if (paid) return { id: paid.p.id, nameAr: paid.p.nameAr, nameEn: paid.p.nameEn, features: paid.p.features, discountBp: paid.p.discountBp, endsAt: paid.endsAt };
  const [free] = await db.select({ p: plans }).from(plans).innerJoin(companies, and(eq(companies.id, companyId), sql`${plans.audience} = ${companies.kind}`)).where(and(eq(plans.monthlyPrice, 0), eq(plans.active, true))).limit(1);
  return { id: free?.p.id ?? null, nameAr: free?.p.nameAr ?? 'من غير باقة', nameEn: free?.p.nameEn ?? 'No plan', features: free?.p.features ?? ['open_network', 'tracking', 'cod'], discountBp: 0, endsAt: null };
}
export const allows = (plan: Pick<Plan, 'features'>, what: Ability): boolean => opens[what].some((f) => plan.features.includes(f));
export async function requirePlan(db: Db, companyId: string, what: Ability, now = Date.now()): Promise<void> {
  if (!allows(await planOf(db, companyId, now), what)) throw new AppError('plan_required', { feature: what });
}
export const abilities = (plan: Plan): Record<Ability, boolean> => Object.fromEntries((Object.keys(opens) as Ability[]).map((k) => [k, allows(plan, k)])) as Record<Ability, boolean>;

/** Marks finished months and tells the owners once. What they allowed stopped at the minute they ended. */
export async function endPlans(db: Database, now = Date.now()): Promise<number> {
  return db.transaction(async (tx) => {
    const ended = await tx.update(subscriptions).set({ status: 'past_due' }).where(and(inArray(subscriptions.status, ['active', 'trial']), lte(subscriptions.renewsAt, new Date(now)))).returning({ companyId: subscriptions.companyId });
    if (ended.length === 0) return 0;
    const owners = await tx.select({ userId: companyMembers.userId, companyId: companyMembers.companyId }).from(companyMembers).where(and(inArray(companyMembers.companyId, ended.map((e) => e.companyId)), inArray(companyMembers.role, ['owner', 'carrier_manager'])));
    if (owners.length > 0) await tx.insert(notifications).values(owners.map((o) => ({ userId: o.userId, kind: 'plan_ended', data: { companyId: o.companyId } })));
    return ended.length;
  });
}
