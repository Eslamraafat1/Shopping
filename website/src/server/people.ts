import { and, asc, count, desc, eq, gte, inArray, isNull, lte, ne, or, sql, type SQL } from 'drizzle-orm';
import type { Database, Tx } from '@/db/client';
import { accounts as authAccounts, apiKeys, auditLogs, availability, blocks, commuters, companies, companyDocuments, companyMembers, conversationMembers, conversations, identityDocuments, incidents, ledgerEntries, liveShares, matchOffers, messages, notificationPreferences, notifications, partnerShops, payouts, pickupAddresses, points, pushTokens, sessions, shipmentLegs, shipments, storeConnections, trips, trustEvents, users, webhooks, workPreferences } from '@/db/schema';
import { accounts } from '@/engines/ledger';
import { payOut } from '@/engines/settlement';
import { MINUTE, toWall } from '@/engines/time';
import { evaluateTrust, trustReasons, type TrustReason } from '@/engines/trust';
import { isStaff, requireCommuter, requireStaff, type Actor, type UserActor } from './actor';
import { store } from './adapters/storage';
import { randomToken, seal, sha256, unseal, unsealBytes } from './crypto';
import { AppError } from './errors';
import { balanceOf, post } from './ledger';
import { limits } from './limits';
import { closeOffers, trustPolicy } from './shipments';
import { cleanImage } from './uploads';

const TZ = 'Africa/Cairo';
export function requireUser(actor: Actor): UserActor { if (actor.kind !== 'user') throw new AppError('forbidden'); return actor; }

// ---------- becoming a commuter ----------
export async function applyAsCommuter(db: Database, actor: Actor, input: { firstName: string; birthDate: string }, now = Date.now()) {
  const { userId } = requireUser(actor);
  const birth = Date.parse(`${input.birthDate}T00:00:00Z`), today = new Date(now);
  if (Number.isNaN(birth) || birth > Date.UTC(today.getUTCFullYear() - 18, today.getUTCMonth(), today.getUTCDate())) throw new AppError('invalid', { field: 'birthDate', reason: 'under_18' });
  const [c] = await db.insert(commuters).values({ userId, firstName: input.firstName, birthDate: input.birthDate }).onConflictDoNothing().returning();
  if (!c) throw new AppError('conflict');
  await db.insert(workPreferences).values({ commuterId: c.id }).onConflictDoNothing();
  return { id: c.id, status: c.status };
}

type DocKind = (typeof identityDocuments.$inferSelect)['kind'];
export async function uploadIdentity(db: Database, actor: Actor, kind: DocKind, image: string, now = Date.now()) {
  const commuterId = requireCommuter(actor);
  const data = await cleanImage(image);
  const id = crypto.randomUUID(), key = `identity/${id}`;
  await store().put(key, Buffer.from(seal(data, `identity:${id}`)));
  const old = await db.select().from(identityDocuments).where(and(eq(identityDocuments.commuterId, commuterId), eq(identityDocuments.kind, kind), ne(identityDocuments.status, 'accepted')));
  await db.transaction(async (tx) => {
    if (old.length > 0) await tx.delete(identityDocuments).where(inArray(identityDocuments.id, old.map((o) => o.id)));
    await tx.insert(identityDocuments).values({ id, commuterId, kind, storageKey: key, contentHash: sha256(data.toString('base64')), deleteAfter: new Date(now + limits.identityDays() * 86_400_000) });
    await tx.update(commuters).set({ status: 'in_review' }).where(and(eq(commuters.id, commuterId), inArray(commuters.status, ['applied', 'rejected'])));
  });
  for (const o of old) await store().remove(o.storageKey);
  return { id, kind, status: 'pending' as const };
}
/** Every view is written to the audit log before the picture is released. */
export async function viewIdentity(db: Database, actor: Actor, id: string): Promise<Buffer> {
  requireStaff(actor, 'support');
  const by = requireUser(actor).userId;
  const [d] = await db.select().from(identityDocuments).where(eq(identityDocuments.id, id));
  if (!d) throw new AppError('not_found');
  await db.insert(auditLogs).values({ actorId: by, action: 'identity.viewed', targetKind: 'identity_document', targetId: id, data: { commuterId: d.commuterId, kind: d.kind } });
  const file = await store().get(d.storageKey);
  if (!file) throw new AppError('not_found');
  return unsealBytes(file.toString(), `identity:${id}`);
}
export async function reviewCommuter(db: Database, actor: Actor, commuterId: string, decision: 'verified' | 'rejected', note: string | undefined, now = Date.now()) {
  requireStaff(actor, 'support');
  const by = requireUser(actor).userId;
  return db.transaction(async (tx) => {
    const [c] = await tx.select().from(commuters).where(eq(commuters.id, commuterId)).for('update');
    if (!c) throw new AppError('not_found');
    if (c.userId === by) throw new AppError('forbidden');
    const docs = await tx.select().from(identityDocuments).where(eq(identityDocuments.commuterId, commuterId));
    if (decision === 'verified' && !docs.some((d) => ['national_id_front', 'passport'].includes(d.kind))) throw new AppError('conflict', { reason: 'no_document' });
    await tx.update(identityDocuments).set({ status: decision === 'verified' ? 'accepted' : 'rejected', note: note ?? null, reviewedBy: by, reviewedAt: new Date(now) }).where(and(eq(identityDocuments.commuterId, commuterId), eq(identityDocuments.status, 'pending')));
    await tx.update(commuters).set({ status: decision, verifiedAt: decision === 'verified' ? new Date(now) : null }).where(eq(commuters.id, commuterId));
    await tx.insert(auditLogs).values({ actorId: by, action: `commuter.${decision}`, targetKind: 'commuter', targetId: commuterId, data: note ? { note } : {} });
    await notify(tx, c.userId, `verification_${decision}`, {});
    return { id: commuterId, status: decision };
  });
}
/** Files first, then rows: a crash in between is finished by the next run. */
export async function deleteExpiredIdentity(db: Database, now = Date.now()): Promise<number> {
  const old = await db.select().from(identityDocuments).where(lte(identityDocuments.deleteAfter, new Date(now))).limit(500);
  for (const d of old) await store().remove(d.storageKey);
  if (old.length > 0) await db.delete(identityDocuments).where(inArray(identityDocuments.id, old.map((d) => d.id)));
  return old.length;
}

// ---------- the commuter's own picture ----------
export async function commuterHome(db: Database, actor: Actor) {
  const id = requireCommuter(actor);
  const [[me], events, [prefs], quiet, rules, held, payable, legs, docs, entries] = await Promise.all([
    db.select().from(commuters).where(eq(commuters.id, id)),
    db.select().from(trustEvents).where(eq(trustEvents.commuterId, id)).orderBy(asc(trustEvents.createdAt)),
    db.select().from(workPreferences).where(eq(workPreferences.commuterId, id)),
    notificationPrefs(db, actor),
    db.select().from(availability).where(eq(availability.commuterId, id)),
    balanceOf(db, accounts.commuterCash(id)), balanceOf(db, accounts.commuterPayable(id)),
    db.select({ shipmentId: shipmentLegs.shipmentId, legId: shipmentLegs.id,
      // Giving the parcel back before pickup is answering this offer again.
      offerId: sql<string | null>`(select o.id from match_offers o where o.leg_id = ${shipmentLegs.id} and o.commuter_id = ${id} and o.status = 'accepted' limit 1)`,
      fromKind: sql<'meeting' | 'partner_shop'>`(select kind from points where id = ${shipmentLegs.fromPointId})`, toKind: sql<'meeting' | 'partner_shop'>`(select kind from points where id = ${shipmentLegs.toPointId})`, status: shipmentLegs.status, state: shipments.state, category: shipments.category, description: shipments.description, size: shipments.size, weightG: shipments.weightG, declaredValue: shipments.declaredValue, cod: shipments.cod, recipientFirstName: shipments.recipientFirstName, deadline: shipments.deadline, company: companies.name, companyId: shipments.companyId, code: shipments.code, relay: sql<boolean>`${shipmentLegs.position} > 0`,
      // An earlier carrier still has it: this person's part has not started.
      early: sql<boolean>`exists (select 1 from shipment_legs x where x.shipment_id = ${shipmentLegs.shipmentId} and x.position < ${shipmentLegs.position} and x.status <> 'done')`,
      last: sql<boolean>`${shipmentLegs.position} = (select max(x.position) from shipment_legs x where x.shipment_id = ${shipmentLegs.shipmentId})`, payout: shipmentLegs.payout, fromPointId: shipmentLegs.fromPointId, toPointId: shipmentLegs.toPointId, pickupAt: shipmentLegs.plannedPickupAt, dropoffAt: shipmentLegs.plannedDropoffAt,
      // The address opens to the first carrier once the parcel is sealed, and closes when they have it.
      atAddress: sql<boolean>`${shipments.pickupAddressId} is not null and ${shipmentLegs.position} = 0`, addressId: pickupAddresses.id, addressCipher: pickupAddresses.addressCipher })
      .from(shipmentLegs).innerJoin(shipments, eq(shipments.id, shipmentLegs.shipmentId)).innerJoin(companies, eq(companies.id, shipments.companyId)).leftJoin(pickupAddresses, and(eq(pickupAddresses.id, shipments.pickupAddressId), eq(shipmentLegs.position, 0), eq(shipmentLegs.status, 'accepted'), eq(shipments.state, 'sealed'))).where(and(eq(shipmentLegs.commuterId, id), inArray(shipmentLegs.status, ['accepted', 'carrying']))).orderBy(asc(shipmentLegs.plannedPickupAt)),
    db.select({ kind: identityDocuments.kind, status: identityDocuments.status }).from(identityDocuments).where(eq(identityDocuments.commuterId, id)),
    db.select({ id: ledgerEntries.id, kind: ledgerEntries.kind, amount: ledgerEntries.amount, createdAt: ledgerEntries.createdAt }).from(ledgerEntries).where(eq(ledgerEntries.accountKey, accounts.commuterPayable(id))).orderBy(desc(ledgerEntries.createdAt)).limit(60),
  ]);
  const trust = evaluateTrust(me!.status === 'verified', events.map((e) => ({ reason: e.reason as TrustReason, at: e.createdAt.getTime(), reversed: e.reversed })), await trustPolicy(db));
  return {
    firstName: me!.firstName, status: me!.status, documents: docs, publicPointsOnly: me!.publicPointsOnly, hasPhoto: me!.photoKey !== null,
    trust: { score: trust.score, level: trust.level, next: trust.next, history: events.slice(-30).reverse().map((e) => ({ id: e.id, reason: e.reason, points: trustReasons[e.reason as TrustReason], at: e.createdAt, reversed: e.reversed, appealStatus: e.appealStatus })) },
    preferences: prefs ? { ...prefs, ...quiet } : null, rules, carrying: legs.map(({ addressId, addressCipher, ...x }) => ({ ...x, pickupAddress: addressId && addressCipher ? unseal(addressCipher, `pickup:${addressId}`) : null })), cashHeld: held, earned: -payable, statement: entries.map((e) => ({ ...e, amount: -e.amount })),
  };
}
/** EGP 10, unless the whole balance is smaller. */
export const MIN_PAYOUT = 1000;
export async function requestCommuterPayout(db: Database, actor: Actor, amount: number, key: string) {
  const id = requireCommuter(actor), account = accounts.commuterPayable(id);
  return db.transaction(async (tx) => {
    await tx.select({ id: commuters.id }).from(commuters).where(eq(commuters.id, id)).for('update');
    const available = -(await balanceOf(tx, account));
    // The last few pounds can always be taken out, or nobody could close an account.
    if (amount < MIN_PAYOUT && amount !== available) throw new AppError('invalid', { field: 'amount', min: MIN_PAYOUT });
    if (amount > available) throw new AppError('limit_reached', { limit: 'balance', available: Math.max(0, available) });
    const [p] = await tx.insert(payouts).values({ accountKey: account, commuterId: id, amount, idempotencyKey: `${id}:${key}`, provider: process.env.PAYOUT_DRIVER ?? 'manual' }).returning();
    await post(tx, payOut(p!.id, account, amount, p!.currency));
    return { id: p!.id, amount, status: p!.status };
  });
}
type Rule = { mode: 'route' | 'on_demand' | 'full_time'; days: number[]; startMin: number; endMin: number; maxParcels: number };
export async function saveWork(db: Database, actor: Actor, w: { rules: Rule[]; daysOff: string[]; paused: boolean } & Partial<NotificationPrefs>) {
  const commuterId = requireCommuter(actor);
  const { rules, daysOff, paused, ...quiet } = w, prefs = { daysOff, paused };
  await db.transaction(async (tx) => {
    await tx.insert(workPreferences).values({ commuterId, ...prefs }).onConflictDoUpdate({ target: workPreferences.commuterId, set: prefs });
    await tx.delete(availability).where(eq(availability.commuterId, commuterId));
    if (rules.length > 0) await tx.insert(availability).values(rules.map((r) => ({ commuterId, ...r })));
    // Older apps still send quiet hours with the work settings.
    if (Object.values(quiet).some((v) => v !== undefined)) await saveNotificationPrefs(tx, actor, { ...await notificationPrefs(tx, actor), ...Object.fromEntries(Object.entries(quiet).filter(([, v]) => v !== undefined)) });
  });
}
export async function appealTrust(db: Database, actor: Actor, eventId: string, text: string): Promise<void> {
  const id = requireCommuter(actor);
  const [e] = await db.update(trustEvents).set({ appealText: text, appealStatus: 'open' }).where(and(eq(trustEvents.id, eventId), eq(trustEvents.commuterId, id), isNull(trustEvents.appealStatus))).returning();
  if (!e) throw new AppError('not_found');
}
export async function decideAppeal(db: Database, actor: Actor, eventId: string, accept: boolean): Promise<void> {
  requireStaff(actor, 'support');
  await db.transaction(async (tx) => {
    const [e] = await tx.update(trustEvents).set({ appealStatus: accept ? 'accepted' : 'declined', ...(accept ? { reversed: true } : {}) }).where(and(eq(trustEvents.id, eventId), eq(trustEvents.appealStatus, 'open'))).returning();
    if (!e) throw new AppError('not_found');
    const [c] = await tx.select({ userId: commuters.userId }).from(commuters).where(eq(commuters.id, e.commuterId));
    await tx.insert(auditLogs).values({ actorId: requireUser(actor).userId, action: accept ? 'appeal.accepted' : 'appeal.declined', targetKind: 'trust_event', targetId: eventId });
    await notify(tx, c!.userId, accept ? 'appeal_accepted' : 'appeal_declined', {});
  });
}

// ---------- notifications ----------
export const notify = (db: Database | Tx, userId: string, kind: string, data: Record<string, string | number>) => db.insert(notifications).values({ userId, kind, data });

export type NotificationPrefs = { quietStartMin: number; quietEndMin: number; dailyNotificationLimit: number };
const defaultPrefs: NotificationPrefs = { quietStartMin: 1320, quietEndMin: 480, dailyNotificationLimit: 6 };
/** Quiet hours and the daily limit belong to the person, whatever they use Belmarra for. */
export async function notificationPrefs(db: Database | Tx, actor: Actor): Promise<NotificationPrefs> {
  const [p] = await db.select({ quietStartMin: notificationPreferences.quietStartMin, quietEndMin: notificationPreferences.quietEndMin, dailyNotificationLimit: notificationPreferences.dailyNotificationLimit }).from(notificationPreferences).where(eq(notificationPreferences.userId, requireUser(actor).userId));
  return p ?? defaultPrefs;
}
export async function saveNotificationPrefs(db: Database | Tx, actor: Actor, p: NotificationPrefs): Promise<NotificationPrefs> {
  await db.insert(notificationPreferences).values({ userId: requireUser(actor).userId, ...p }).onConflictDoUpdate({ target: notificationPreferences.userId, set: { ...p, updatedAt: new Date() } });
  return p;
}
/** Which waiting notifications may be pushed now: outside quiet hours and under the daily limit. */
export async function duePushes(db: Database, now = Date.now(), limit = 200) {
  const waiting = await db.select({ n: notifications, prefs: notificationPreferences }).from(notifications)
    .leftJoin(notificationPreferences, eq(notificationPreferences.userId, notifications.userId))
    .where(and(isNull(notifications.pushedAt), isNull(notifications.readAt), gte(notifications.createdAt, new Date(now - 24 * 60 * MINUTE)))).orderBy(asc(notifications.createdAt)).limit(limit);
  const minute = toWall(now, TZ).minuteOfDay;
  const ids = [...new Set(waiting.map((w) => w.n.userId))];
  const sent = ids.length === 0 ? [] : await db.select({ id: notifications.userId, n: count() }).from(notifications).where(and(inArray(notifications.userId, ids), gte(notifications.pushedAt, new Date(now - 24 * 60 * MINUTE)))).groupBy(notifications.userId);
  const used = new Map(sent.map((s) => [s.id, s.n]));
  return waiting.flatMap(({ n, prefs }) => {
    const { quietStartMin: a, quietEndMin: b, dailyNotificationLimit: max } = prefs ?? defaultPrefs;
    const quiet = a === b ? false : a < b ? minute >= a && minute < b : minute >= a || minute < b;
    const soFar = used.get(n.userId) ?? 0;
    if (quiet || soFar >= max) return [];
    used.set(n.userId, soFar + 1);
    return [n];
  });
}
export async function inbox(db: Database, actor: Actor) {
  const { userId } = requireUser(actor);
  return db.select({ id: notifications.id, kind: notifications.kind, data: notifications.data, readAt: notifications.readAt, createdAt: notifications.createdAt }).from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(100);
}
export async function markRead(db: Database, actor: Actor): Promise<void> {
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, requireUser(actor).userId), isNull(notifications.readAt)));
}
export async function savePushToken(db: Database, actor: Actor, token: string, platform: 'ios' | 'android' | 'web'): Promise<void> {
  const { userId } = requireUser(actor);
  // A shared phone belongs to whoever signed in last.
  await db.insert(pushTokens).values({ userId, token, platform }).onConflictDoUpdate({ target: pushTokens.token, set: { userId, platform } });
}

// ---------- conversations ----------
export async function openConversation(db: Database, actor: Actor, input: { kind: 'support' | 'shipment'; shipmentId?: string | undefined; subject?: string | undefined; body: string }) {
  const { userId, commuterId } = requireUser(actor);
  return db.transaction(async (tx) => {
    const others: string[] = [];
    let found: string | undefined;
    if (input.kind === 'shipment') {
      const [s] = await tx.select().from(shipments).where(eq(shipments.id, input.shipmentId ?? ''));
      const legs = s ? await tx.select({ c: shipmentLegs.commuterId, userId: commuters.userId }).from(shipmentLegs).innerJoin(commuters, eq(commuters.id, shipmentLegs.commuterId)).where(eq(shipmentLegs.shipmentId, s.id)) : [];
      const members = s ? await tx.select({ userId: companyMembers.userId }).from(companyMembers).where(eq(companyMembers.companyId, s.companyId)) : [];
      if (!s || !(members.some((m) => m.userId === userId) || (commuterId && legs.some((l) => l.c === commuterId)))) throw new AppError('not_found');
      others.push(...legs.map((l) => l.userId), ...members.map((m) => m.userId));
      const [blocked] = await tx.select({ id: blocks.id }).from(blocks).where(or(and(inArray(blocks.userId, others), eq(blocks.blockedId, userId)), and(eq(blocks.userId, userId), inArray(blocks.blockedId, others)))).limit(1);
      if (blocked) throw new AppError('forbidden');
      [{ id: found } = { id: undefined }] = await tx.select({ id: conversations.id }).from(conversations).where(and(eq(conversations.shipmentId, s.id), eq(conversations.kind, 'shipment'))).limit(1);
    }
    const id = found ?? (await tx.insert(conversations).values({ kind: input.kind, shipmentId: input.shipmentId ?? null, subject: input.subject ?? null }).returning())[0]!.id;
    await tx.insert(conversationMembers).values([...new Set([userId, ...others])].map((u) => ({ conversationId: id, userId: u }))).onConflictDoNothing();
    await tx.insert(messages).values({ conversationId: id, senderId: userId, body: input.body });
    for (const u of new Set(others.filter((o) => o !== userId))) await notify(tx, u, 'message', { conversationId: id });
    return { id };
  });
}
async function requireMember(db: Database, actor: Actor, id: string): Promise<UserActor> {
  const me = requireUser(actor);
  const [m] = await db.select().from(conversationMembers).where(and(eq(conversationMembers.conversationId, id), eq(conversationMembers.userId, me.userId)));
  const [c] = await db.select().from(conversations).where(eq(conversations.id, id));
  if (!c || (!m && !(c.kind === 'support' && isStaff(actor, 'support')))) throw new AppError('not_found');
  return me;
}
export async function readConversation(db: Database, actor: Actor, id: string) {
  const me = await requireMember(db, actor, id);
  await db.update(conversationMembers).set({ readAt: new Date() }).where(and(eq(conversationMembers.conversationId, id), eq(conversationMembers.userId, me.userId)));
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, me.userId), eq(notifications.kind, 'message'), isNull(notifications.readAt), sql`${notifications.data}->>'conversationId' = ${id}`));
  const rows = await db.select().from(messages).where(eq(messages.conversationId, id)).orderBy(asc(messages.createdAt)).limit(500);
  return { items: rows.map((m) => ({ id: m.id, mine: m.senderId === me.userId, body: m.body, at: m.createdAt })) };
}
export async function sendMessage(db: Database, actor: Actor, id: string, body: string): Promise<void> {
  const me = await requireMember(db, actor, id);
  await db.transaction(async (tx) => {
    await tx.insert(messages).values({ conversationId: id, senderId: me.userId, body });
    for (const m of await tx.select().from(conversationMembers).where(and(eq(conversationMembers.conversationId, id), ne(conversationMembers.userId, me.userId)))) await notify(tx, m.userId, 'message', { conversationId: id });
  });
}
export async function listConversations(db: Database, actor: Actor) {
  const me = requireUser(actor);
  return db.select({ id: conversations.id, kind: conversations.kind, subject: conversations.subject,
    about: sql<string | null>`(select description from shipments where id = ${conversations.shipmentId})`,
    last: sql<string | null>`(select m.body from messages m where m.conversation_id = ${conversations.id} order by m.created_at desc limit 1)`, shipmentId: conversations.shipmentId, status: conversations.status, createdAt: conversations.createdAt }).from(conversations)
    .innerJoin(conversationMembers, and(eq(conversationMembers.conversationId, conversations.id), eq(conversationMembers.userId, me.userId))).orderBy(desc(conversations.createdAt)).limit(100);
}

// ---------- personal safety ----------
export async function block(db: Database, actor: Actor, kind: 'user' | 'company', id: string): Promise<void> {
  const me = requireUser(actor);
  await db.transaction(async (tx) => {
    await tx.insert(blocks).values({ userId: me.userId, blockedKind: kind, blockedId: id }).onConflictDoNothing();
    // Their parcels leave my list at once, and go to somebody else.
    if (kind === 'company' && me.commuterId) await closeOffers(tx, and(eq(matchOffers.commuterId, me.commuterId), inArray(matchOffers.shipmentId, tx.select({ id: shipments.id }).from(shipments).where(eq(shipments.companyId, id))))!);
  });
}
export async function listBlocks(db: Database, actor: Actor) {
  return db.select({ kind: blocks.blockedKind, id: blocks.blockedId, at: blocks.createdAt, name: sql<string | null>`case when ${blocks.blockedKind} = 'company' then (select name from companies where id = ${blocks.blockedId}) else (select first_name from commuters where user_id = ${blocks.blockedId}) end` })
    .from(blocks).where(eq(blocks.userId, requireUser(actor).userId)).orderBy(desc(blocks.createdAt));
}
export async function unblock(db: Database, actor: Actor, kind: 'user' | 'company', id: string): Promise<void> {
  await db.delete(blocks).where(and(eq(blocks.userId, requireUser(actor).userId), eq(blocks.blockedKind, kind), eq(blocks.blockedId, id)));
}
/** Stops every trip at once, without deleting them. */
export async function pauseEverything(db: Database, actor: Actor, paused: boolean): Promise<void> {
  const id = requireCommuter(actor);
  await db.transaction(async (tx) => {
    await tx.insert(workPreferences).values({ commuterId: id, paused }).onConflictDoUpdate({ target: workPreferences.commuterId, set: { paused } });
    if (paused) await closeOffers(tx, eq(matchOffers.commuterId, id));
  });
}
/** Records the report. The answer says plainly that nobody has been called. */
export async function safetyReport(db: Database, actor: Actor, details: string) {
  const { userId } = requireUser(actor);
  const [i] = await db.insert(incidents).values({ reportedBy: userId, kind: 'personal_safety', severity: 'high', details }).returning({ id: incidents.id });
  return { id: i!.id, emergencyServicesCalled: false as const };
}
export async function shareHandover(db: Database, actor: Actor, shipmentId: string, now = Date.now()) {
  const me = requireUser(actor);
  const [leg] = await db.select({ id: shipmentLegs.id }).from(shipmentLegs).where(and(eq(shipmentLegs.shipmentId, shipmentId), eq(shipmentLegs.commuterId, me.commuterId ?? ''))).limit(1);
  if (!leg) throw new AppError('not_found');
  const token = randomToken(), expiresAt = new Date(now + 4 * 60 * MINUTE);
  await db.insert(liveShares).values({ userId: me.userId, shipmentId, tokenHash: sha256(token), expiresAt });
  return { token, expiresAt };
}
/** For the trusted person: which point, when, and whether it is done. Not where the commuter is. */
export async function readShare(db: Database, token: string, now = Date.now()) {
  const [r] = await db.select({ state: shipments.state, ar: points.nameAr, en: points.nameEn, name: commuters.firstName, dropoffAt: shipmentLegs.plannedDropoffAt, expiresAt: liveShares.expiresAt }).from(liveShares)
    .innerJoin(commuters, eq(commuters.userId, liveShares.userId)).innerJoin(shipments, eq(shipments.id, liveShares.shipmentId)).innerJoin(shipmentLegs, and(eq(shipmentLegs.shipmentId, shipments.id), eq(shipmentLegs.commuterId, commuters.id))).innerJoin(points, eq(points.id, shipmentLegs.toPointId))
    .where(and(eq(liveShares.tokenHash, sha256(token)), isNull(liveShares.revokedAt), sql`${liveShares.expiresAt} > ${new Date(now).toISOString()}::timestamptz`)).limit(1);
  if (!r) throw new AppError('not_found');
  return { firstName: r.name, point: { ar: r.ar, en: r.en }, state: r.state, expectedAt: r.dropoffAt, expiresAt: r.expiresAt };
}

// ---------- leaving ----------
/** Removes the person and keeps the books: money rows stay, linked to an account that names nobody. */
export async function deleteAccount(db: Database, actor: Actor): Promise<void> {
  const me = requireUser(actor);
  const files: string[] = [];
  await db.transaction(async (tx) => {
    // Money on its way out could still come back, and there must be someone for it to come back to.
    const sentOut = async (of: SQL): Promise<void> => { const [p] = await tx.select({ id: payouts.id }).from(payouts).where(and(of, inArray(payouts.status, ['requested', 'processing']))).limit(1); if (p) throw new AppError('conflict', { reason: 'payout_open' }); };
    for (const c of me.companies.filter((x) => x.role !== 'staff')) {
      const [other] = await tx.select({ id: companyMembers.id }).from(companyMembers).where(and(eq(companyMembers.companyId, c.id), ne(companyMembers.userId, me.userId), ne(companyMembers.role, 'staff'))).limit(1);
      const [live] = await tx.select({ id: shipments.id }).from(shipments).where(and(eq(shipments.companyId, c.id), eq(shipments.testMode, false), inArray(shipments.state, ['matching', 'matched', 'sealed', 'picked_up', 'in_transit', 'ready_for_handover', 'handover_failed', 'rescheduled', 'returning', 'incident', 'delivered']))).limit(1);
      const owed = await balanceOf(tx, accounts.companyPayable(c.id));
      if (other) continue;
      if (live) throw new AppError('conflict', { reason: 'parcels_open' });
      await sentOut(eq(payouts.companyId, c.id));
      if (owed !== 0) throw new AppError('conflict', { reason: 'balance_open', of: 'company', amount: -owed, cash: 0 });
      // With nobody left to run it, the company stops answering keys, shops and webhooks.
      await tx.update(companies).set({ status: 'suspended', phone: null }).where(eq(companies.id, c.id));
      await tx.update(apiKeys).set({ revokedAt: new Date() }).where(and(eq(apiKeys.companyId, c.id), isNull(apiKeys.revokedAt)));
      await tx.update(webhooks).set({ active: false }).where(eq(webhooks.companyId, c.id));
      files.push(...(await tx.delete(companyDocuments).where(eq(companyDocuments.companyId, c.id)).returning()).map((d) => d.storageKey));
      await tx.delete(pickupAddresses).where(eq(pickupAddresses.companyId, c.id));
      await tx.update(storeConnections).set({ active: false }).where(eq(storeConnections.companyId, c.id));
    }
    // A shop's shelf may hold other people's parcels and cash, so support closes it first.
    const [shop] = await tx.select({ id: partnerShops.id }).from(partnerShops).where(and(eq(partnerShops.operatorUserId, me.userId), eq(partnerShops.status, 'active'))).limit(1);
    if (shop) throw new AppError('conflict', { reason: 'shop_open' });
    if (me.commuterId) {
      const id = me.commuterId;
      const [live] = await tx.select({ id: shipmentLegs.id }).from(shipmentLegs).where(and(eq(shipmentLegs.commuterId, id), inArray(shipmentLegs.status, ['accepted', 'carrying']))).limit(1);
      if (live) throw new AppError('conflict', { reason: 'parcels_open' });
      await sentOut(eq(payouts.commuterId, id));
      const cash = await balanceOf(tx, accounts.commuterCash(id)), earned = -(await balanceOf(tx, accounts.commuterPayable(id)));
      if (cash !== 0 || earned !== 0) throw new AppError('conflict', { reason: 'balance_open', of: 'commuter', amount: earned, cash });
      await closeOffers(tx, eq(matchOffers.commuterId, id));
      const [face] = await tx.select({ key: commuters.photoKey }).from(commuters).where(eq(commuters.id, id));
      if (face?.key) files.push(face.key);
      files.push(...(await tx.delete(identityDocuments).where(eq(identityDocuments.commuterId, id)).returning()).map((d) => d.storageKey));
      await tx.update(shipmentLegs).set({ tripInstanceId: null }).where(eq(shipmentLegs.commuterId, id));
      await tx.delete(matchOffers).where(eq(matchOffers.commuterId, id));
      await tx.delete(trips).where(eq(trips.commuterId, id));
      await tx.delete(availability).where(eq(availability.commuterId, id));
      await tx.delete(workPreferences).where(eq(workPreferences.commuterId, id));
      await tx.update(commuters).set({ firstName: '—', birthDate: null, homeAreaId: null, status: 'suspended', payoutMethod: null, photoKey: null }).where(eq(commuters.id, id));
    }
    await tx.delete(sessions).where(eq(sessions.userId, me.userId));
    await tx.delete(authAccounts).where(eq(authAccounts.userId, me.userId));
    for (const t of [pushTokens, notifications, notificationPreferences, blocks, liveShares]) await tx.delete(t).where(eq(t.userId, me.userId));
    await tx.delete(companyMembers).where(eq(companyMembers.userId, me.userId));
    await tx.update(messages).set({ body: '—' }).where(eq(messages.senderId, me.userId));
    await tx.update(users).set({ name: '—', email: `${me.userId}@deleted.invalid`, phoneNumber: null, phoneNumberVerified: false, image: null, staffRole: null, deletedAt: new Date() }).where(eq(users.id, me.userId));
  });
  for (const f of files) await store().remove(f);
}
