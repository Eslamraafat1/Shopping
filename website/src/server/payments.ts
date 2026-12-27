import { and, eq, inArray } from 'drizzle-orm';
import type { Database, Tx } from '@/db/client';
import { companies, payments, plans, subscriptions, users } from '@/db/schema';
import { accounts, balanced } from '@/engines/ledger';
import type { Actor } from './actor';
import { paymentProvider } from './adapters/payments';
import { requireOwner } from './company';
import { AppError } from './errors';
import { post } from './ledger';
import { planOf } from './plans';

/** Starts a payment for a plan, or to top up a company's balance. */
export async function startPayment(db: Database, actor: Actor, companyId: string, i: { purpose: 'subscription'; planId: string } | { purpose: 'top_up'; amount: number }, key: string, origin: string) {
  const userId = requireOwner(actor, companyId);
  const [[user], [company]] = await Promise.all([db.select().from(users).where(eq(users.id, userId)), db.select().from(companies).where(eq(companies.id, companyId))]);
  let amount = 0, currency = 'EGP';
  if (i.purpose === 'subscription') {
    const [plan] = await db.select().from(plans).where(and(eq(plans.id, i.planId), eq(plans.active, true)));
    if (!plan || (plan.audience === 'carrier') !== (company!.kind === 'carrier')) throw new AppError('invalid', { field: 'planId' });
    ({ monthlyPrice: amount, currency } = plan);
    if (amount === 0) {
      // A paid month runs to its end; the free plan is what comes after it anyway.
      const now = await planOf(db, companyId);
      if (now.endsAt) throw new AppError('conflict', { reason: 'plan_running', endsAt: now.endsAt });
      await activate(db, companyId, plan.id); return { id: null, url: null };
    }
  } else amount = i.amount;
  const provider = paymentProvider(), id = i.purpose === 'subscription' ? `${crypto.randomUUID()}.${i.planId}` : crypto.randomUUID();
  const [p] = await db.insert(payments).values({ id, companyId, purpose: i.purpose, amount, currency, provider: provider.name, idempotencyKey: `${companyId}:${key}` }).onConflictDoNothing().returning();
  if (!p) throw new AppError('conflict');
  const c = await provider.start({ id, amount, currency, email: user!.email, name: user!.name, phone: user!.phoneNumber, returnUrl: `${origin}/${user!.locale}/${company!.kind === 'carrier' ? 'carrier' : 'company'}/wallet`, callbackUrl: `${origin}/api/hooks/payments/${provider.name}` });
  if (c.providerRef) await db.update(payments).set({ providerRef: c.providerRef }).where(eq(payments.id, id));
  return { id, url: c.url };
}

/** Paying for the same plan early adds the new month after the one already paid for. A free plan has no end. */
export async function activate(db: Database | Tx, companyId: string, planId: string, now = Date.now()): Promise<void> {
  const [[plan], old] = [await db.select({ price: plans.monthlyPrice }).from(plans).where(eq(plans.id, planId)),
    await db.update(subscriptions).set({ status: 'cancelled' }).where(and(eq(subscriptions.companyId, companyId), inArray(subscriptions.status, ['active', 'trial', 'past_due']))).returning({ planId: subscriptions.planId, renewsAt: subscriptions.renewsAt })];
  const from = Math.max(now, ...old.filter((o) => o.planId === planId).map((o) => o.renewsAt?.getTime() ?? 0));
  await db.insert(subscriptions).values({ companyId, planId, status: 'active', renewsAt: plan!.price === 0 ? null : new Date(from + 30 * 86_400_000) });
}

/** Only a signed message from the provider can mark something paid; the browser's return page cannot. */
export async function receivePayment(db: Database, providerName: string, request: { url: URL; headers: Headers; body: string }, now = Date.now()): Promise<{ status: string }> {
  const m = paymentProvider(providerName).verify(request);
  if (!m) throw new AppError('unauthenticated');
  return db.transaction(async (tx) => {
    const [p] = await tx.select().from(payments).where(and(eq(payments.id, m.paymentId), eq(payments.provider, providerName))).for('update');
    if (!p) throw new AppError('not_found');
    if (p.status === 'paid' || m.status === 'pending') return { status: p.status };
    if (m.amount !== p.amount || m.currency !== p.currency) throw new AppError('conflict', { reason: 'amount' });
    await tx.update(payments).set({ status: m.status, providerRef: m.providerRef }).where(eq(payments.id, p.id));
    if (m.status !== 'paid') return { status: m.status };
    const credit = p.purpose === 'top_up' ? accounts.companyPayable(p.companyId) : accounts.revenue;
    await post(tx, balanced({ key: `payment:${p.id}`, kind: `payment_${p.purpose}`, currency: p.currency, lines: [{ account: accounts.bank, amount: p.amount }, { account: credit, amount: -p.amount }] }));
    const planId = p.id.split('.')[1];
    if (p.purpose === 'subscription' && planId) await activate(tx, p.companyId, planId, now);
    return { status: 'paid' };
  });
}
