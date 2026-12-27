import { and, desc, eq, gt, isNull, lt, sql } from 'drizzle-orm';
import type { Database, Tx } from '@/db/client';
import { auditLogs, carrierCompanies, companies, companyBranding, companyMembers, disputes, drafts, invoices, ledgerEntries, lineStops, points, pricingRules, ratings, sealRequests, seals, shipmentLegs, shipments } from '@/db/schema';

import { distanceMeters } from '@/engines/geo';
import { matchOne, type MatchTrip, type Reason } from '@/engines/matching';
import { defaultPricing, priceShipment } from '@/engines/pricing';
import { addDays, fromWall, MINUTE, toWall } from '@/engines/time';
import { defaultTrustPolicy } from '@/engines/trust';
import { requireCompany, requireStaff, type Actor } from './actor';
import { randomToken, sha256 } from './crypto';
import { AppError } from './errors';
import { notify, requireUser } from './people';

const TZ = 'Africa/Cairo';
type EstimateInput = { fromPointId: string; toPointId: string; days: number[]; departsAt: string; detourLimitMin: number; parcelsPerTrip: number };

/**
 * What a trip could earn, from the real price rule and the real matcher run on sample parcels.
 * It is an estimate: the assumptions are returned with it and are shown beside the number.
 */
export async function estimateTrip(db: Database, i: EstimateInput, now = Date.now()) {
  const all = await db.select().from(points).where(eq(points.active, true));
  const from = all.find((p) => p.id === i.fromPointId), to = all.find((p) => p.id === i.toPointId);
  if (!from || !to || from.id === to.id) throw new AppError('invalid');
  const [rule] = await db.select().from(pricingRules).where(and(eq(pricingRules.countryCode, 'EG'), eq(pricingRules.active, true))).limit(1);
  const pricing = rule?.config ?? defaultPricing;
  // Follow a known line when both ends are on one; otherwise go straight.
  const stopRows = await db.select().from(lineStops);
  const line = [...new Set(stopRows.map((s) => s.lineId))].map((id) => stopRows.filter((s) => s.lineId === id).sort((a, b) => a.position - b.position)).find((s) => s.some((x) => x.pointId === from.id) && s.some((x) => x.pointId === to.id));
  let route = [{ point: from, minute: 0 }, { point: to, minute: Math.max(8, Math.round(distanceMeters(from, to) / 330)) }];
  if (line) {
    const a = line.findIndex((s) => s.pointId === from.id), b = line.findIndex((s) => s.pointId === to.id);
    const part = a < b ? line.slice(a, b + 1) : line.slice(b, a + 1).reverse();
    route = part.flatMap((s) => { const p = all.find((x) => x.id === s.pointId); return p ? [{ point: p, minute: Math.abs(s.minutesFromStart - part[0]!.minutesFromStart) }] : []; });
  }
  const today = toWall(now, TZ).date;
  const date = Array.from({ length: 8 }, (_, d) => addDays(today, d)).find((d) => i.days.includes(new Date(`${d}T00:00:00Z`).getUTCDay()) && fromWall(d, i.departsAt, TZ) > now) ?? addDays(today, 7);
  const start = fromWall(date, i.departsAt, TZ);
  const trip: MatchTrip = { id: 'estimate', commuterId: 'you', stops: route.map((r) => ({ pointId: r.point.id, lat: r.point.lat, lng: r.point.lng, at: start + r.minute * MINUTE })), detourLimitMin: i.detourLimitMin, freeUnits: 6, maxWeightG: 5000, carrying: 0, cashHeld: 0, verified: true, trust: defaultTrustPolicy[1]!, reliability: 0.8, idleHours: 24 };
  const samples: { fromPointId: string; toPointId: string; category: string; size: 'S' | 'M'; payout: number; addedMinutes: number; reasons: Reason[] }[] = [];
  const kinds = [['fashion', 'M'], ['books_gifts', 'S'], ['beauty', 'S'], ['handmade', 'M']] as const;
  for (const a of all) for (const b of all) {
    if (a.id === b.id || samples.length >= 60) continue;
    const [category, size] = kinds[samples.length % kinds.length]!;
    const r = matchOne(trip, { id: `${a.id}:${b.id}`, companyId: 'sample', origin: { pointId: a.id, lat: a.lat, lng: a.lng }, destination: { pointId: b.id, lat: b.lat, lng: b.lng }, readyAt: start - 60 * MINUTE, deadline: start + 6 * 60 * MINUTE, size, weightG: 600, declaredValue: 40_000, cod: 0 });
    if (!('match' in r)) continue;
    const p = priceShipment({ ...pricing, id: rule?.id ?? pricing.id }, { size, mode: 'route', km: (distanceMeters(a, b) * 1.3) / 1000, pointCount: [a, b].filter((x) => x.kind === 'partner_shop').length, cod: 0 });
    samples.push({ fromPointId: a.id, toPointId: b.id, category, size, payout: p.commuterPayout, addedMinutes: r.match.addedMinutes, reasons: r.match.reasons });
  }
  const pay = samples.map((s) => s.payout).sort((a, b) => a - b);
  const typical = pay[Math.floor(pay.length / 2)] ?? 0;
  const tripsPerMonth = Math.round((i.days.length * 52) / 12);
  // Not every trip finds a parcel. Half is an assumption for a new network, not a measurement.
  const fillBp = 5000;
  const perMonth = (perTrip: number): number => Math.round((typical * perTrip * tripsPerMonth * fillBp) / 10_000);
  return { simulation: true as const, currency: 'EGP' as const, stops: route.map((r) => ({ pointId: r.point.id, minute: r.minute })), samples: samples.sort((a, b) => a.addedMinutes - b.addedMinutes).slice(0, 6), typicalPayout: typical, monthly: perMonth(i.parcelsPerTrip), assumptions: { tripsPerMonth, parcelsPerTrip: i.parcelsPerTrip, tripsWithParcelBp: fillBp } };
}

// ---------- drafts: a visitor's work is kept until they sign up ----------
export async function saveDraft(db: Database, kind: 'trip' | 'brand', data: Record<string, unknown>, now = Date.now()) {
  const token = randomToken();
  await db.insert(drafts).values({ kind, data, tokenHash: sha256(token), expiresAt: new Date(now + 7 * 86_400_000) });
  return { token };
}
export async function readDraft(db: Database, token: string, now = Date.now()) {
  const [d] = await db.select().from(drafts).where(and(eq(drafts.tokenHash, sha256(token)), isNull(drafts.claimedBy), gt(drafts.expiresAt, new Date(now))));
  if (!d) throw new AppError('not_found');
  return { kind: d.kind, data: d.data };
}
/** Marks a draft used, once. The caller has already created the real record from it. */
export async function claimDraft(db: Database, actor: Actor, token: string, now = Date.now()) {
  const { userId } = requireUser(actor);
  const [d] = await db.update(drafts).set({ claimedBy: userId }).where(and(eq(drafts.tokenHash, sha256(token)), isNull(drafts.claimedBy), gt(drafts.expiresAt, new Date(now)))).returning();
  if (!d) throw new AppError('not_found');
  return { kind: d.kind, data: d.data };
}

export async function createCompany(db: Database, actor: Actor, i: { kind: 'brand' | 'carrier'; name: string; industry?: string | undefined; color?: string | undefined }) {
  const { userId } = requireUser(actor);
  const id = crypto.randomUUID();
  return db.transaction(async (tx) => {
    const [c] = await tx.insert(companies).values({ id, kind: i.kind, name: i.name, slug: `c-${id.slice(0, 8)}`, industry: i.industry ?? null }).returning();
    await tx.insert(companyMembers).values({ companyId: id, userId, role: i.kind === 'brand' ? 'owner' : 'carrier_manager' });
    await tx.insert(companyBranding).values({ companyId: id, displayName: i.name, ...(i.color ? { color: i.color } : {}) });
    if (i.kind === 'carrier') await tx.insert(carrierCompanies).values({ companyId: id });
    return { id: c!.id, name: c!.name, status: c!.status };
  });
}
/** Seal numbers come from one global sequence, so no two companies can ever hold the same one. */
export async function issueSeals(db: Database, actor: Actor, companyId: string, quantity: number) {
  requireStaff(actor, 'support');
  return db.transaction((tx) => makeSeals(tx, companyId, quantity));
}
async function makeSeals(tx: Tx, companyId: string, quantity: number) {
    await tx.execute(sql`select pg_advisory_xact_lock(421337)`);
    const [top] = await tx.select({ n: sql<string>`coalesce(max(substring(${seals.number} from '^BM-(\\d+)$')::bigint), 100000)` }).from(seals);
    const first = Number(top!.n) + 1;
    const rows = await tx.insert(seals).values(Array.from({ length: quantity }, (_, k) => ({ number: `BM-${String(first + k).padStart(6, '0')}`, companyId }))).returning({ number: seals.number });
    return { from: rows[0]!.number, to: rows.at(-1)!.number, quantity };
}
/** A company asks for seals from its panel. Asking again while one request waits changes nothing. */
export async function requestSeals(db: Database, actor: Actor, companyId: string, quantity: number) {
  requireCompany(actor, companyId);
  const [c] = await db.select({ status: companies.status }).from(companies).where(eq(companies.id, companyId));
  if (c?.status === 'suspended') throw new AppError('forbidden');
  const [r] = await db.insert(sealRequests).values({ companyId, quantity, requestedBy: requireUser(actor).userId }).onConflictDoNothing().returning();
  if (!r) throw new AppError('conflict', { reason: 'already_requested' });
  return { id: r.id, quantity: r.quantity, status: r.status, createdAt: r.createdAt };
}
export async function answerSealRequest(db: Database, actor: Actor, id: string, quantity: number, now = Date.now()) {
  requireStaff(actor, 'support');
  return db.transaction(async (tx) => {
    const [r] = await tx.select().from(sealRequests).where(eq(sealRequests.id, id)).for('update');
    if (!r) throw new AppError('not_found');
    if (r.status !== 'open') throw new AppError('conflict');
    const made = quantity > 0 ? await makeSeals(tx, r.companyId, quantity) : null;
    const [done] = await tx.update(sealRequests).set({ status: made ? 'issued' : 'declined', firstNumber: made?.from ?? null, lastNumber: made?.to ?? null, quantity: made ? quantity : r.quantity, decidedAt: new Date(now) }).where(eq(sealRequests.id, id)).returning();
    await tx.insert(auditLogs).values({ actorId: requireUser(actor).userId, action: made ? 'seals.issued' : 'seals.declined', targetKind: 'company', targetId: r.companyId, data: { quantity } });
    if (r.requestedBy) await notify(tx, r.requestedBy, made ? 'seals_issued' : 'seals_declined', { companyId: r.companyId, ...(made ? { from: made.from, to: made.to } : {}) });
    return { id: done!.id, status: done!.status, from: done!.firstNumber, to: done!.lastNumber };
  });
}
export async function availableSeals(db: Database, actor: Actor, companyId: string) {
  requireCompany(actor, companyId);
  const rows = await db.select({ number: seals.number }).from(seals).where(and(eq(seals.companyId, companyId), eq(seals.status, 'issued'))).orderBy(seals.number).limit(20);
  const [n] = await db.select({ n: sql<number>`count(*)::int` }).from(seals).where(and(eq(seals.companyId, companyId), eq(seals.status, 'issued')));
  const requests = await db.select({ id: sealRequests.id, quantity: sealRequests.quantity, status: sealRequests.status, firstNumber: sealRequests.firstNumber, lastNumber: sealRequests.lastNumber, createdAt: sealRequests.createdAt }).from(sealRequests).where(eq(sealRequests.companyId, companyId)).orderBy(desc(sealRequests.createdAt)).limit(10);
  return { next: rows.map((r) => r.number), remaining: n!.n, requests };
}

// ---------- ratings and disputes ----------
async function partyIn(db: Database, actor: Actor, shipmentId: string) {
  const [s] = await db.select().from(shipments).where(eq(shipments.id, shipmentId));
  const u = requireUser(actor);
  if (!s) throw new AppError('not_found');
  const legs = await db.select().from(shipmentLegs).where(eq(shipmentLegs.shipmentId, shipmentId));
  if (u.companies.some((c) => c.id === s.companyId)) return { s, legs, me: { kind: 'company' as const, id: s.companyId } };
  if (u.commuterId && legs.some((l) => l.commuterId === u.commuterId)) return { s, legs, me: { kind: 'commuter' as const, id: u.commuterId } };
  throw new AppError('not_found');
}
export async function rate(db: Database, actor: Actor, shipmentId: string, stars: number, comment?: string): Promise<void> {
  const { s, legs, me } = await partyIn(db, actor, shipmentId);
  if (!['delivered', 'settled', 'returned'].includes(s.state)) throw new AppError('wrong_state', { state: s.state });
  const to = me.kind === 'company' ? [...new Set(legs.flatMap((l) => (l.commuterId ? [l.commuterId] : [])))].map((id) => ({ kind: 'commuter' as const, id })) : [{ kind: 'company' as const, id: s.companyId }];
  await db.insert(ratings).values(to.map((t) => ({ shipmentId, fromKind: me.kind, fromId: me.id, toKind: t.kind, toId: t.id, stars, comment: comment ?? null }))).onConflictDoNothing();
}
export async function openDispute(db: Database, actor: Actor, shipmentId: string, subject: string) {
  const { me } = await partyIn(db, actor, shipmentId);
  const [d] = await db.insert(disputes).values({ shipmentId, openedByKind: me.kind, openedById: me.id, subject }).returning();
  return { id: d!.id, status: d!.status };
}
export async function answerDispute(db: Database, actor: Actor, id: string, outcome: string) {
  requireStaff(actor, 'support');
  const [d] = await db.update(disputes).set({ status: 'closed', outcome }).where(and(eq(disputes.id, id), eq(disputes.status, 'open'))).returning();
  if (!d) throw new AppError('not_found');
  return { id: d.id, status: d.status };
}

// ---------- invoices ----------
export async function listInvoices(db: Database, actor: Actor, companyId: string) {
  requireCompany(actor, companyId);
  return db.select().from(invoices).where(eq(invoices.companyId, companyId)).orderBy(desc(invoices.periodStart));
}
/** One invoice for each company and month, built from what the ledger really charged. */
export async function invoiceMonth(db: Database, now = Date.now()): Promise<number> {
  const month = toWall(now, TZ).date.slice(0, 7), periodEnd = addDays(`${month}-01`, -1), periodStart = `${periodEnd.slice(0, 7)}-01`;
  const [a, b] = [new Date(fromWall(periodStart, '00:00', TZ)), new Date(fromWall(`${month}-01`, '00:00', TZ))];
  const rows = await db.select({ companyId: shipments.companyId, currency: ledgerEntries.currency, n: sql<number>`count(*)::int`, total: sql<string>`sum(${ledgerEntries.amount})` }).from(ledgerEntries).innerJoin(shipments, eq(shipments.id, ledgerEntries.shipmentId))
    .where(and(eq(ledgerEntries.kind, 'shipment_settled'), eq(ledgerEntries.accountKey, sql`'company:' || ${shipments.companyId} || ':payable'`), gt(ledgerEntries.createdAt, a), lt(ledgerEntries.createdAt, b))).groupBy(shipments.companyId, ledgerEntries.currency);
  if (rows.length === 0) return 0;
  // Shipping fees were already taken from the company's balance, so the invoice is a paid record.
  const made = await db.insert(invoices).values(rows.map((r) => ({ companyId: r.companyId, number: `BM-${periodStart.slice(0, 7)}-${r.companyId.slice(0, 8)}`, periodStart, periodEnd, currency: r.currency, total: Number(r.total), lines: [{ label: 'shipments', quantity: r.n, amount: Number(r.total) }], status: 'paid' as const }))).onConflictDoNothing().returning({ id: invoices.id });
  return made.length;
}

/** Rebuilds reliability from the last 50 finished parcels, on top of a starting 80% worth ten parcels. */
export async function refreshReliability(db: Database): Promise<number> {
  const rows = await db.execute(sql`
    update commuters c set reliability_bp = r.bp from (
      select commuter_id, round((80000 + sum(case when on_time then 10000 else 0 end))::numeric / (10 + count(*)))::int as bp from (
        select l.commuter_id, s.delivered_at <= s.deadline as on_time, row_number() over (partition by l.commuter_id order by s.delivered_at desc) as n
        from shipment_legs l join shipments s on s.id = l.shipment_id where l.status = 'done' and s.delivered_at is not null and l.commuter_id is not null
      ) x where n <= 50 group by commuter_id
    ) r where r.commuter_id = c.id and c.reliability_bp <> r.bp returning c.id`);
  return (rows as unknown as { rows: unknown[] }).rows.length;
}
