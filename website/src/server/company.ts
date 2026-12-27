import { and, count, desc, eq, gte, inArray, isNull, sql } from 'drizzle-orm';
import type { Database } from '@/db/client';
import { apiKeys, areas, auditLogs, claims, codCollections, commuters, companies, companyBranding, companyMembers, ledgerEntries, networkMembers, payouts, points, privateNetworks, shipmentEvents, shipmentLegs, shipments, users, webhookDeliveries, webhooks } from '@/db/schema';
import { createShipmentSchema } from '@/contract/shipments';
import { accounts } from '@/engines/ledger';
import { payOut } from '@/engines/settlement';
import { requireCommuter, requireCompany, type Actor } from './actor';
import { fingerprint, randomCode, randomToken, seal, sha256 } from './crypto';
import { parseCsv } from './csv';
import { AppError } from './errors';
import { balanceOf, post, reserved } from './ledger';
import { checkOutboundUrl } from './net';
import { MIN_PAYOUT } from './people';
import { abilities, planOf, requirePlan } from './plans';
import { createShipment } from './shipments';

/** Settings, money, keys and team belong to the owner, not to every member of staff or to an API key. */
export function requireOwner(actor: Actor, companyId: string): string {
  requireCompany(actor, companyId);
  if (actor.kind !== 'user' || !actor.companies.some((c) => c.id === companyId && c.role !== 'staff')) throw new AppError('forbidden');
  return actor.userId;
}
const audit = (db: Pick<Database, 'insert'>, actorId: string, action: string, targetKind: string, targetId: string, data: Record<string, unknown> = {}) =>
  db.insert(auditLogs).values({ actorId, action, targetKind, targetId, data });

// ---------- keys and webhooks ----------
export async function createApiKey(db: Database, actor: Actor, companyId: string, name: string, testMode: boolean) {
  const by = requireOwner(actor, companyId);
  if (!testMode) await requirePlan(db, companyId, 'api');
  const raw = `bm_${testMode ? 'test' : 'live'}_${randomToken()}`;
  const [k] = await db.insert(apiKeys).values({ companyId, name, testMode, prefix: raw.slice(0, 14), keyHash: sha256(raw) }).returning();
  await audit(db, by, 'api_key.created', 'api_key', k!.id, { companyId, testMode });
  return { id: k!.id, name, testMode, prefix: k!.prefix, /** Shown once and never stored. */ key: raw };
}
export async function listApiKeys(db: Database, actor: Actor, companyId: string) {
  requireOwner(actor, companyId);
  return db.select({ id: apiKeys.id, name: apiKeys.name, prefix: apiKeys.prefix, testMode: apiKeys.testMode, lastUsedAt: apiKeys.lastUsedAt, createdAt: apiKeys.createdAt }).from(apiKeys).where(and(eq(apiKeys.companyId, companyId), isNull(apiKeys.revokedAt))).orderBy(desc(apiKeys.createdAt));
}
export async function revokeApiKey(db: Database, actor: Actor, companyId: string, id: string): Promise<void> {
  const by = requireOwner(actor, companyId);
  const [k] = await db.update(apiKeys).set({ revokedAt: new Date() }).where(and(eq(apiKeys.id, id), eq(apiKeys.companyId, companyId), isNull(apiKeys.revokedAt))).returning();
  if (!k) throw new AppError('not_found');
  await audit(db, by, 'api_key.revoked', 'api_key', id, { companyId });
}
export async function createWebhook(db: Database, actor: Actor, companyId: string, url: string, events: string[]) {
  const by = requireOwner(actor, companyId);
  await checkOutboundUrl(url);
  const id = crypto.randomUUID(), secret = `whsec_${randomToken()}`;
  await db.insert(webhooks).values({ id, companyId, url, events, secretCipher: seal(secret, `webhook:${id}`) });
  await audit(db, by, 'webhook.created', 'webhook', id, { companyId, url });
  return { id, url, events, secret };
}
export async function listWebhooks(db: Database, actor: Actor, companyId: string) {
  requireOwner(actor, companyId);
  const [hooks, recent] = await Promise.all([
    db.select({ id: webhooks.id, url: webhooks.url, events: webhooks.events, active: webhooks.active }).from(webhooks).where(eq(webhooks.companyId, companyId)),
    db.select({ id: webhookDeliveries.id, webhookId: webhookDeliveries.webhookId, event: webhookDeliveries.event, status: webhookDeliveries.status, attempts: webhookDeliveries.attempts, responseStatus: webhookDeliveries.responseStatus, createdAt: webhookDeliveries.createdAt })
      .from(webhookDeliveries).where(eq(webhookDeliveries.companyId, companyId)).orderBy(desc(webhookDeliveries.createdAt)).limit(50),
  ]);
  return { items: hooks, deliveries: recent };
}
export async function deleteWebhook(db: Database, actor: Actor, companyId: string, id: string): Promise<void> {
  requireOwner(actor, companyId);
  const gone = await db.delete(webhooks).where(and(eq(webhooks.id, id), eq(webhooks.companyId, companyId))).returning({ id: webhooks.id });
  if (gone.length === 0) throw new AppError('not_found');
}

// ---------- branding and settings ----------
export async function saveBranding(db: Database, actor: Actor, companyId: string, b: { displayName: string; color: string; messageAr?: string | undefined; messageEn?: string | undefined }) {
  requireOwner(actor, companyId);
  const row = { displayName: b.displayName, color: b.color, messageAr: b.messageAr ?? null, messageEn: b.messageEn ?? null };
  const [saved] = await db.insert(companyBranding).values({ companyId, ...row }).onConflictDoUpdate({ target: companyBranding.companyId, set: row }).returning();
  return saved!;
}
export async function saveSettings(db: Database, actor: Actor, companyId: string, settings: (typeof companies.$inferSelect)['settings']) {
  const by = requireOwner(actor, companyId);
  // Going back to the open network is always possible.
  if (settings.networkMode !== 'open' || settings.ownCouriersFirst) await requirePlan(db, companyId, 'network');
  const [c] = await db.update(companies).set({ settings }).where(eq(companies.id, companyId)).returning();
  await audit(db, by, 'company.settings', 'company', companyId, settings);
  return c!.settings;
}
export async function saveProfile(db: Database, actor: Actor, companyId: string, p: { name: string; industry: string | null; phone: string | null }) {
  const by = requireOwner(actor, companyId);
  await db.update(companies).set(p).where(eq(companies.id, companyId));
  await audit(db, by, 'company.profile', 'company', companyId, { name: p.name });
  return companyProfile(db, actor, companyId);
}
export async function companyProfile(db: Database, actor: Actor, companyId: string) {
  requireCompany(actor, companyId);
  const [[c], [b], plan] = await Promise.all([db.select().from(companies).where(eq(companies.id, companyId)), db.select().from(companyBranding).where(eq(companyBranding.companyId, companyId)), planOf(db, companyId)]);
  return { id: c!.id, kind: c!.kind, name: c!.name, slug: c!.slug, industry: c!.industry, phone: c!.phone, status: c!.status, settings: c!.settings, branding: b ?? null, plan: { id: plan.id, nameAr: plan.nameAr, nameEn: plan.nameEn, endsAt: plan.endsAt, can: abilities(plan) } };
}

// ---------- private network ----------
export async function createInvite(db: Database, actor: Actor, companyId: string, name: string, payoutOverride?: number) {
  requireOwner(actor, companyId);
  await requirePlan(db, companyId, 'network');
  const code = randomCode(10);
  const inviteCodeHash = fingerprint(code, 'invite');
  const [old] = await db.select().from(privateNetworks).where(eq(privateNetworks.companyId, companyId)).limit(1);
  const values = { name, inviteCodeHash, payoutOverride: payoutOverride ?? null };
  const [n] = old ? await db.update(privateNetworks).set(values).where(eq(privateNetworks.id, old.id)).returning() : await db.insert(privateNetworks).values({ companyId, ...values }).returning();
  return { id: n!.id, name: n!.name, code };
}
export async function joinNetwork(db: Database, actor: Actor, code: string) {
  const commuterId = requireCommuter(actor);
  const [n] = await db.select({ id: privateNetworks.id, companyId: privateNetworks.companyId, company: companies.name }).from(privateNetworks).innerJoin(companies, eq(companies.id, privateNetworks.companyId))
    .where(eq(privateNetworks.inviteCodeHash, fingerprint(code.trim().toUpperCase(), 'invite')));
  if (!n) throw new AppError('not_found');
  await db.insert(networkMembers).values({ companyId: n.companyId, networkId: n.id, commuterId, status: 'requested' }).onConflictDoNothing();
  return { company: n.company, status: 'requested' };
}
/** A company sees a first name, reliability and parcels carried for it. Never a phone, a route or a timetable. */
export async function listNetwork(db: Database, actor: Actor, companyId: string) {
  requireCompany(actor, companyId);
  const [networks, members, carried] = await Promise.all([
    db.select({ id: privateNetworks.id, name: privateNetworks.name, payoutOverride: privateNetworks.payoutOverride }).from(privateNetworks).where(eq(privateNetworks.companyId, companyId)),
    db.select({ id: networkMembers.id, commuterId: networkMembers.commuterId, firstName: commuters.firstName, status: networkMembers.status, group: networkMembers.group, priority: networkMembers.priority, isOwnCourier: networkMembers.isOwnCourier, reliabilityBp: commuters.reliabilityBp })
      .from(networkMembers).innerJoin(commuters, eq(commuters.id, networkMembers.commuterId)).where(eq(networkMembers.companyId, companyId)).orderBy(networkMembers.priority),
    db.select({ id: shipmentLegs.commuterId, n: count() }).from(shipmentLegs).where(and(eq(shipmentLegs.companyId, companyId), eq(shipmentLegs.status, 'done'))).groupBy(shipmentLegs.commuterId),
  ]);
  return { networks, members: members.map(({ commuterId, ...m }) => ({ ...m, carried: carried.find((c) => c.id === commuterId)?.n ?? 0 })) };
}
export async function updateMember(db: Database, actor: Actor, companyId: string, id: string, change: { status?: 'approved' | 'removed' | undefined; group?: string | null | undefined; priority?: number | undefined; isOwnCourier?: boolean | undefined }) {
  requireCompany(actor, companyId);
  const set = Object.fromEntries(Object.entries(change).filter(([, v]) => v !== undefined));
  if (Object.keys(set).length === 0) throw new AppError('invalid');
  // Removing someone is always possible.
  if (change.status !== 'removed') await requirePlan(db, companyId, 'network');
  const [m] = await db.update(networkMembers).set(set).where(and(eq(networkMembers.id, id), eq(networkMembers.companyId, companyId))).returning();
  if (!m) throw new AppError('not_found');
  return { id: m.id, status: m.status, group: m.group, priority: m.priority, isOwnCourier: m.isOwnCourier };
}

// ---------- money ----------
export async function wallet(db: Database, actor: Actor, companyId: string) {
  requireCompany(actor, companyId);
  const account = accounts.companyPayable(companyId);
  const [balance, held, promised, entries, sent] = await Promise.all([
    balanceOf(db, account),
    db.select({ n: sql<string>`coalesce(sum(${codCollections.amount}), 0)` }).from(codCollections).where(and(eq(codCollections.companyId, companyId), eq(codCollections.status, 'held'))),
    reserved(db, companyId),
    db.select({ id: ledgerEntries.id, kind: ledgerEntries.kind, amount: ledgerEntries.amount, shipmentId: ledgerEntries.shipmentId, createdAt: ledgerEntries.createdAt }).from(ledgerEntries).where(eq(ledgerEntries.accountKey, account)).orderBy(desc(ledgerEntries.createdAt)).limit(100),
    db.select().from(payouts).where(eq(payouts.companyId, companyId)).orderBy(desc(payouts.createdAt)).limit(50),
  ]);
  const withCarriers = Number(held[0]!.n);
  // Payable is a credit. Cash still with a carrier is owed, but cannot be paid out yet, and shipping already ordered stays put aside.
  return { owed: -balance, withCarriers, reserved: promised, available: Math.max(0, -balance - withCarriers - promised), entries: entries.map((e) => ({ ...e, amount: -e.amount })), payouts: sent.map((p) => ({ id: p.id, amount: p.amount, status: p.status, createdAt: p.createdAt, paidAt: p.paidAt })) };
}
export async function requestPayout(db: Database, actor: Actor, companyId: string, amount: number, key: string) {
  requireOwner(actor, companyId);
  const account = accounts.companyPayable(companyId);
  return db.transaction(async (tx) => {
    // The company row is the lock: two requests cannot both spend the same balance.
    await tx.select({ id: companies.id }).from(companies).where(eq(companies.id, companyId)).for('update');
    const [held] = await tx.select({ n: sql<string>`coalesce(sum(${codCollections.amount}), 0)` }).from(codCollections).where(and(eq(codCollections.companyId, companyId), eq(codCollections.status, 'held')));
    const available = -(await balanceOf(tx, account)) - Number(held!.n) - (await reserved(tx, companyId));
    if (amount < MIN_PAYOUT && amount !== available) throw new AppError('invalid', { field: 'amount', min: MIN_PAYOUT });
    if (amount > available) throw new AppError('limit_reached', { limit: 'balance', available: Math.max(0, available) });
    const [p] = await tx.insert(payouts).values({ accountKey: account, companyId, amount, idempotencyKey: `${companyId}:${key}`, provider: process.env.PAYOUT_DRIVER ?? 'manual' }).returning();
    await post(tx, payOut(p!.id, account, amount, p!.currency));
    return { id: p!.id, amount, status: p!.status };
  });
}

// ---------- import ----------
export const importColumns = ['reference', 'category', 'description', 'size', 'weightG', 'declaredValue', 'cod', 'originPointId', 'destinationPointId', 'recipientFirstName', 'recipientPhone', 'deadline'] as const;
/** Good rows are created and bad rows are reported by line, so one mistake never blocks the file. Amounts are in pounds. */
export async function importShipments(db: Database, actor: Actor, companyId: string, csv: string, batch: string, now = Date.now()) {
  requireCompany(actor, companyId);
  const [head, ...rows] = parseCsv(csv);
  const names = (head ?? []).map((h) => h.trim());
  const missing = importColumns.filter((c) => c !== 'reference' && !names.includes(c));
  if (missing.length > 0) throw new AppError('invalid', { missingColumns: missing });
  if (rows.length > 500) throw new AppError('invalid', { reason: 'too_many_rows', max: 500 });
  const created: { row: number; id: string; code: string }[] = [], errors: { row: number; field: string; message: string }[] = [];
  const pounds = (v: string | undefined): number => (/^\d+(\.\d{1,2})?$/.test(v ?? '') ? Math.round(Number(v) * 100) : Number.NaN);
  for (const [i, cells] of rows.entries()) {
    const row = i + 2, r = Object.fromEntries(names.map((n, k) => [n, cells[k]?.trim() ?? '']));
    const parsed = createShipmentSchema.safeParse({ ...r, reference: r.reference || undefined, recipientLocale: r.recipientLocale || undefined, networkGroup: r.networkGroup || undefined, weightG: Number(r.weightG), declaredValue: pounds(r.declaredValue), cod: r.cod ? pounds(r.cod) : 0 });
    if (!parsed.success) { errors.push(...parsed.error.issues.map((x) => ({ row, field: x.path.join('.'), message: x.message }))); continue; }
    try {
      const s = await createShipment(db, actor, companyId, parsed.data, `import:${batch}:${row}`, now);
      created.push({ row, id: s.id, code: s.code });
    } catch (e) {
      if (!(e instanceof AppError)) throw e;
      errors.push({ row, field: (e.details as { field?: string } | undefined)?.field ?? '', message: e.code });
    }
  }
  return { created, errors };
}

// ---------- overview ----------
export async function overview(db: Database, actor: Actor, companyId: string, now = Date.now()) {
  requireCompany(actor, companyId);
  const since = new Date(now - 30 * 86_400_000), mine = eq(shipments.companyId, companyId);
  const [states, [month], days] = await Promise.all([
    db.select({ state: shipments.state, n: count() }).from(shipments).where(mine).groupBy(shipments.state),
    db.select({ created: count(), delivered: sql<string>`count(${shipments.deliveredAt})`, onTime: sql<string>`count(*) filter (where ${shipments.deliveredAt} <= ${shipments.deadline})`, sameDay: sql<string>`count(*) filter (where ${shipments.promise} = 'same_day')` }).from(shipments).where(and(mine, gte(shipments.createdAt, since))),
    db.select({ day: sql<string>`to_char(${shipments.createdAt} at time zone 'Africa/Cairo', 'YYYY-MM-DD')`.as('day'), n: count() }).from(shipments).where(and(mine, gte(shipments.createdAt, since))).groupBy(sql`day`).orderBy(sql`day`),
  ]);
  return { states: Object.fromEntries(states.map((s) => [s.state, s.n])), last30Days: { created: month!.created, delivered: Number(month!.delivered), onTime: Number(month!.onTime), sameDay: Number(month!.sameDay) }, days };
}
export async function listClaims(db: Database, actor: Actor, companyId: string) {
  requireCompany(actor, companyId);
  return db.select({ id: claims.id, shipmentId: claims.shipmentId, code: shipments.code, description: shipments.description, amount: claims.amount, approvedAmount: claims.approvedAmount, reason: claims.reason, status: claims.status, createdAt: claims.createdAt }).from(claims).innerJoin(shipments, eq(shipments.id, claims.shipmentId)).where(eq(claims.companyId, companyId)).orderBy(desc(claims.createdAt)).limit(200);
}
export async function companyAnalytics(db: Database, actor: Actor, companyId: string, now = Date.now()) {
  requireCompany(actor, companyId);
  const recent = and(eq(shipments.companyId, companyId), gte(shipments.createdAt, new Date(now - 30 * 86_400_000)));
  const day = (c: unknown) => sql<string>`to_char(${c} at time zone 'Africa/Cairo', 'YYYY-MM-DD')`;
  const [created, delivered, categories, places, [sum], failed] = await Promise.all([
    db.select({ day: day(shipments.createdAt).as('day'), n: count() }).from(shipments).where(recent).groupBy(sql`day`),
    db.select({ day: day(shipments.deliveredAt).as('day'), n: count() }).from(shipments).where(and(recent, sql`${shipments.deliveredAt} is not null`)).groupBy(sql`day`),
    db.select({ category: shipments.category, n: count() }).from(shipments).where(recent).groupBy(shipments.category).orderBy(desc(count())),
    db.select({ ar: areas.nameAr, en: areas.nameEn, n: count() }).from(shipments).innerJoin(points, eq(points.id, shipments.destinationPointId)).innerJoin(areas, eq(areas.id, points.areaId)).where(recent).groupBy(areas.id, areas.nameAr, areas.nameEn).orderBy(desc(count())).limit(8),
    db.select({ total: count(), delivered: sql<number>`count(${shipments.deliveredAt})::int`, onTime: sql<number>`count(*) filter (where ${shipments.deliveredAt} <= ${shipments.deadline})::int`, returned: sql<number>`count(*) filter (where ${shipments.state} in ('returning', 'returned'))::int`, cod: sql<number>`coalesce(sum(${shipments.cod}) filter (where ${shipments.deliveredAt} is not null), 0)::bigint::int`, hours: sql<number>`coalesce(avg(extract(epoch from ${shipments.deliveredAt} - ${shipments.confirmedAt})) / 3600, 0)::float` }).from(shipments).where(recent),
    db.select({ reason: sql<string>`coalesce(${shipmentEvents.data} ->> 'reason', 'other')`.as('reason'), n: count() }).from(shipmentEvents).innerJoin(shipments, eq(shipments.id, shipmentEvents.shipmentId)).where(and(recent, eq(shipmentEvents.toState, 'handover_failed'))).groupBy(sql`reason`),
  ]);
  return { created, deliveredDays: delivered, categories, places, failed, totals: sum! };
}
export async function team(db: Database, actor: Actor, companyId: string) {
  requireCompany(actor, companyId);
  return db.select({ id: companyMembers.id, name: users.name, email: users.email, role: companyMembers.role }).from(companyMembers).innerJoin(users, eq(users.id, companyMembers.userId)).where(eq(companyMembers.companyId, companyId));
}
/** Adds someone who already has an account. The answer is the same when they do not, so addresses cannot be probed. */
export async function addTeamMember(db: Database, actor: Actor, companyId: string, email: string): Promise<void> {
  const by = requireOwner(actor, companyId);
  const [u] = await db.select({ id: users.id }).from(users).where(and(eq(users.email, email.toLowerCase()), isNull(users.deletedAt)));
  if (!u) return;
  await db.insert(companyMembers).values({ companyId, userId: u.id, role: 'staff' }).onConflictDoNothing();
  await audit(db, by, 'team.added', 'company', companyId, { userId: u.id });
}
export async function removeTeamMember(db: Database, actor: Actor, companyId: string, id: string): Promise<void> {
  const by = requireOwner(actor, companyId);
  const gone = await db.delete(companyMembers).where(and(eq(companyMembers.id, id), eq(companyMembers.companyId, companyId), inArray(companyMembers.role, ['staff']))).returning();
  if (gone.length === 0) throw new AppError('not_found');
  await audit(db, by, 'team.removed', 'company', companyId, { userId: gone[0]!.userId });
}
