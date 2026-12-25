import { and, asc, count, desc, eq, gte, ilike, inArray, isNotNull, ne, or, sql } from 'drizzle-orm';
import type { Database } from '@/db/client';
import { areas, auditLogs, capacityRequests, carrierCompanies, claims, codCollections, commuters, companies, countries, custodyRecords, disputes, identityDocuments, incidents, leads, ledgerAccounts, ledgerEntries, matchOffers, partnerShops, payouts, points, pricingRules, shipmentEvents, shipmentLegs, shipments, testimonials, tripInstances, trustEvents, trustLevels, users } from '@/db/schema';
import { accounts, reverse } from '@/engines/ledger';
import { matchOne } from '@/engines/matching';
import { priceShipment, type PricingRule } from '@/engines/pricing';
import { payOut } from '@/engines/settlement';
import { isStaff, requireCompany, requireStaff, type Actor } from './actor';
import { AppError } from './errors';
import { balanceOf, post } from './ledger';
import { matcherInputs } from './shipments';

const by = (a: Actor): string | null => (a.kind === 'user' ? a.userId : null);
const log = (db: Pick<Database, 'insert'>, a: Actor, action: string, targetKind: string, targetId: string | null, data: Record<string, unknown> = {}) => db.insert(auditLogs).values({ actorId: by(a), action, targetKind, targetId, data });

// ---------- partner points ----------
export async function pointHome(db: Database, actor: Actor, pointId: string) {
  if (!(actor.kind === 'user' && actor.pointIds.includes(pointId)) && !isStaff(actor, 'support')) throw new AppError('not_found');
  const [[shop], shelf, arriving, cash, payable] = await Promise.all([
    db.select({ capacity: partnerShops.shelfCapacity, nameAr: points.nameAr, nameEn: points.nameEn }).from(partnerShops).innerJoin(points, eq(points.id, partnerShops.pointId)).where(eq(partnerShops.pointId, pointId)),
    // On the shelf: the latest custody record gives the parcel to this point.
    db.select({ id: shipments.id, code: shipments.code, state: shipments.state, size: shipments.size, cod: shipments.cod, since: custodyRecords.occurredAt }).from(custodyRecords).innerJoin(shipments, eq(shipments.id, custodyRecords.shipmentId))
      .where(and(eq(custodyRecords.toKind, 'point'), eq(custodyRecords.toId, pointId), sql`${custodyRecords.position} = (select max(c.position) from custody_records c where c.shipment_id = ${custodyRecords.shipmentId})`)).orderBy(asc(custodyRecords.occurredAt)),
    db.select({ id: shipments.id, size: shipments.size, expectedAt: shipmentLegs.plannedDropoffAt }).from(shipmentLegs).innerJoin(shipments, eq(shipments.id, shipmentLegs.shipmentId)).where(and(eq(shipmentLegs.toPointId, pointId), eq(shipmentLegs.status, 'carrying'))).orderBy(asc(shipmentLegs.plannedDropoffAt)),
    balanceOf(db, accounts.pointCash(pointId)), balanceOf(db, accounts.pointPayable(pointId)),
  ]);
  if (!shop) throw new AppError('not_found');
  return { ...shop, shelf, arriving, cashHeld: cash, earned: -payable };
}

// ---------- shipping companies ----------
export async function carrierHome(db: Database, actor: Actor, companyId: string) {
  requireCompany(actor, companyId);
  const [[profile], requests, people, weekly] = await Promise.all([
    db.select().from(carrierCompanies).where(eq(carrierCompanies.companyId, companyId)),
    db.select({ id: capacityRequests.id, areaId: capacityRequests.areaId, nameAr: areas.nameAr, nameEn: areas.nameEn, startsOn: capacityRequests.startsOn, endsOn: capacityRequests.endsOn, dailyVolume: capacityRequests.dailyVolume, coveredDaily: capacityRequests.coveredDaily, status: capacityRequests.status }).from(capacityRequests).innerJoin(areas, eq(areas.id, capacityRequests.areaId)).where(eq(capacityRequests.companyId, companyId)).orderBy(desc(capacityRequests.createdAt)),
    db.select({ firstName: commuters.firstName, reliabilityBp: commuters.reliabilityBp, parcels: count() }).from(shipmentLegs).innerJoin(commuters, eq(commuters.id, shipmentLegs.commuterId)).where(eq(shipmentLegs.companyId, companyId)).groupBy(commuters.id, commuters.firstName, commuters.reliabilityBp).orderBy(desc(count())),
    db.select({ weekday: sql<number>`extract(dow from ${shipments.createdAt} at time zone 'Africa/Cairo')::int`.as('weekday'), n: count() }).from(shipments).where(and(eq(shipments.companyId, companyId), gte(shipments.createdAt, new Date(Date.now() - 28 * 86_400_000)))).groupBy(sql`weekday`),
  ]);
  if (!profile) throw new AppError('forbidden');
  // An honest forecast: the average of the last four weeks, by weekday.
  return { serviceAreaIds: profile.serviceAreaIds, whiteLabel: profile.whiteLabel, requests, people, forecast: Array.from({ length: 7 }, (_, d) => ({ weekday: d, parcels: Math.round(((weekly.find((w) => w.weekday === d)?.n ?? 0) / 4) * 10) / 10 })) };
}
/** Covered capacity is counted from trips that really end in the area, not promised. */
export async function requestCapacity(db: Database, actor: Actor, companyId: string, input: { areaId: string; startsOn: string; endsOn: string; dailyVolume: number }) {
  requireCompany(actor, companyId);
  const [c] = await db.select().from(carrierCompanies).where(eq(carrierCompanies.companyId, companyId));
  if (!c) throw new AppError('forbidden');
  if (input.endsOn < input.startsOn) throw new AppError('invalid', { field: 'endsOn' });
  const [free] = await db.select({ n: sql<string>`count(*)`, days: sql<string>`count(distinct ${tripInstances.date})` }).from(tripInstances)
    .where(and(sql`exists (select 1 from trips t where t.id = ${tripInstances.tripId} and t.to_area_id = ${input.areaId} and t.status = 'active')`, eq(tripInstances.usedUnits, 0), gte(tripInstances.date, input.startsOn), sql`${tripInstances.date} <= ${input.endsOn}`));
  const coveredDaily = Math.min(input.dailyVolume, Math.floor(Number(free!.n) / Math.max(1, Number(free!.days))));
  const [r] = await db.insert(capacityRequests).values({ companyId, ...input, coveredDaily, status: coveredDaily >= input.dailyVolume ? 'covered' : coveredDaily > 0 ? 'partly_covered' : 'open' }).returning();
  return r!;
}

// ---------- claims ----------
export async function openClaim(db: Database, actor: Actor, shipmentId: string, amount: number, reason: string) {
  const [s] = await db.select().from(shipments).where(eq(shipments.id, shipmentId));
  if (!s) throw new AppError('not_found');
  requireCompany(actor, s.companyId);
  if (amount > s.declaredValue) throw new AppError('invalid', { field: 'amount', max: s.declaredValue });
  const [old] = await db.select({ id: claims.id }).from(claims).where(and(eq(claims.shipmentId, shipmentId), ne(claims.status, 'declined'))).limit(1);
  if (old) throw new AppError('conflict');
  const [c] = await db.insert(claims).values({ shipmentId, companyId: s.companyId, amount, reason, currency: s.currency }).returning();
  return c!;
}
export async function decideClaim(db: Database, actor: Actor, id: string, approvedAmount: number, now = Date.now()) {
  requireStaff(actor, 'finance');
  return db.transaction(async (tx) => {
    const [c] = await tx.select().from(claims).where(eq(claims.id, id)).for('update');
    if (!c) throw new AppError('not_found');
    if (c.status !== 'open') throw new AppError('conflict');
    if (approvedAmount > c.amount) throw new AppError('invalid', { field: 'approvedAmount' });
    if (approvedAmount > 0) await post(tx, { key: `claim:${id}`, kind: 'claim_approved', currency: c.currency, lines: [{ account: accounts.claimsReserve, amount: approvedAmount }, { account: accounts.companyPayable(c.companyId), amount: -approvedAmount }] }, c.shipmentId);
    const [done] = await tx.update(claims).set({ status: approvedAmount > 0 ? 'approved' : 'declined', approvedAmount, decidedAt: new Date(now) }).where(eq(claims.id, id)).returning();
    await log(tx, actor, 'claim.decided', 'claim', id, { approvedAmount });
    return done!;
  });
}

// ---------- admin ----------
export async function health(db: Database, actor: Actor, now = Date.now()) {
  requireStaff(actor, 'support', 'finance');
  const day = new Date(now - 86_400_000), n = async (q: Promise<{ n: number }[]>): Promise<number> => (await q)[0]?.n ?? 0;
  const [today, delivered, waiting, late, openIncidents, review, heldCash, revenue, supply, states] = await Promise.all([
    n(db.select({ n: count() }).from(shipments).where(gte(shipments.createdAt, day))),
    n(db.select({ n: count() }).from(shipments).where(gte(shipments.deliveredAt, day))),
    n(db.select({ n: count() }).from(shipments).where(eq(shipments.state, 'matching'))),
    n(db.select({ n: count() }).from(shipments).where(and(inArray(shipments.state, ['matching', 'matched', 'sealed', 'picked_up', 'in_transit', 'ready_for_handover']), sql`${shipments.deadline} < ${new Date(now).toISOString()}::timestamptz`))),
    n(db.select({ n: count() }).from(incidents).where(ne(incidents.status, 'resolved'))),
    n(db.select({ n: count() }).from(commuters).where(eq(commuters.status, 'in_review'))),
    db.select({ n: sql<string>`coalesce(sum(${codCollections.amount}), 0)` }).from(codCollections).where(eq(codCollections.status, 'held')),
    db.select({ n: sql<string>`coalesce(-sum(${ledgerEntries.amount}), 0)` }).from(ledgerEntries).where(and(eq(ledgerEntries.accountKey, accounts.revenue), gte(ledgerEntries.createdAt, day))),
    n(db.select({ n: count() }).from(tripInstances).where(and(eq(tripInstances.status, 'planned'), gte(tripInstances.departsAt, new Date(now)), sql`${tripInstances.departsAt} < ${new Date(now + 86_400_000).toISOString()}::timestamptz`))),
    db.select({ state: shipments.state, n: count() }).from(shipments).groupBy(shipments.state),
  ]);
  const alerts = [late > 0 && { code: 'late_parcels', count: late }, openIncidents > 0 && { code: 'open_incidents', count: openIncidents }, review > 0 && { code: 'people_waiting_for_review', count: review }].filter((x) => x !== false);
  return { healthy: late === 0 && openIncidents === 0, alerts, createdToday: today, deliveredToday: delivered, waitingForMatch: waiting, tripsNext24h: supply, cashHeld: Number(heldCash[0]!.n), revenueToday: Number(revenue[0]!.n), states: Object.fromEntries(states.map((s) => [s.state, s.n])) };
}
/** Replays the engine for one parcel and gives the reason for every trip it considered. */
export async function inspectMatch(db: Database, actor: Actor, shipmentId: string, now = Date.now()) {
  requireStaff(actor, 'support');
  const { target, candidates } = await matcherInputs(db, shipmentId, now);
  const people = candidates.length ? await db.select({ id: commuters.id, firstName: commuters.firstName }).from(commuters).where(inArray(commuters.id, candidates.map((c) => c.commuterId))) : [];
  const rows = candidates.map((c) => { const r = matchOne(c, target); return { firstName: people.find((p) => p.id === c.commuterId)?.firstName, departsAt: new Date(c.stops[0]!.at), trustLevel: c.trust.level, ...('match' in r ? { fits: true as const, score: r.match.score, addedMinutes: r.match.addedMinutes, reasons: r.match.reasons } : { fits: false as const, why: r.mismatch }) }; });
  const offers = await db.select({ firstName: commuters.firstName, status: matchOffers.status, scoreBp: matchOffers.scoreBp, payout: matchOffers.payout }).from(matchOffers).innerJoin(commuters, eq(commuters.id, matchOffers.commuterId)).where(eq(matchOffers.shipmentId, shipmentId));
  return { considered: rows.sort((a, b) => Number(b.fits) - Number(a.fits) || (('score' in b ? b.score : 0) ?? 0) - (('score' in a ? a.score : 0) ?? 0)), offers };
}
/** Parcels wanted against seats available, for each pair of areas. The gap is where to grow next. */
export async function demandSupply(db: Database, actor: Actor, now = Date.now()) {
  requireStaff(actor, 'support', 'finance');
  const from = new Date(now - 30 * 86_400_000).toISOString();
  const demand = await db.execute(sql`select a.area_id as "from", b.area_id as "to", count(*)::int as n from shipments s join points a on a.id = s.origin_point_id join points b on b.id = s.destination_point_id where s.created_at >= ${from}::timestamptz group by 1, 2`);
  const supply = await db.execute(sql`select t.from_area_id as "from", t.to_area_id as "to", count(*)::int as n from trip_instances i join trips t on t.id = i.trip_id where i.status = 'planned' group by 1, 2`);
  type Row = { from: string; to: string; n: number };
  const rows = (x: unknown): Row[] => (x as { rows: Row[] }).rows;
  const pairs = new Map<string, { from: string; to: string; parcels: number; trips: number }>();
  for (const [kind, list] of [['parcels', rows(demand)], ['trips', rows(supply)]] as const) for (const r of list) {
    const p = pairs.get(`${r.from}>${r.to}`) ?? { from: r.from, to: r.to, parcels: 0, trips: 0 };
    p[kind] = r.n; pairs.set(`${r.from}>${r.to}`, p);
  }
  return [...pairs.values()].sort((a, b) => (b.parcels - b.trips) - (a.parcels - a.trips));
}
export async function previewPricing(db: Database, actor: Actor, next: PricingRule) {
  requireStaff(actor, 'finance');
  const recent = await db.select({ s: shipments, a: sql<number>`(select lat from points where id = ${shipments.originPointId})`, km: sql<number>`(select 1.3 * 111.2 * sqrt(power(a.lat - b.lat, 2) + power((a.lng - b.lng) * cos(radians(a.lat)), 2)) from points a, points b where a.id = ${shipments.originPointId} and b.id = ${shipments.destinationPointId})` }).from(shipments).orderBy(desc(shipments.createdAt)).limit(200);
  const before = { companyPrice: 0, commuterPayout: 0, platformFee: 0 }, after = { ...before };
  let warnings = 0;
  for (const { s, km } of recent) {
    const p = priceShipment(next, { size: s.size, mode: s.mode, km: Number(km), pointCount: s.priceSnapshot.pointFee > 0 ? 1 : 0, cod: s.cod });
    if (p.warnings.length > 0) warnings++;
    for (const k of ['companyPrice', 'commuterPayout', 'platformFee'] as const) { before[k] += s.priceSnapshot[k]; after[k] += p[k]; }
  }
  return { sample: recent.length, before, after, warnings };
}
export async function activatePricing(db: Database, actor: Actor, name: string, config: PricingRule) {
  requireStaff(actor, 'finance');
  return db.transaction(async (tx) => {
    await tx.update(pricingRules).set({ active: false }).where(and(eq(pricingRules.countryCode, 'EG'), eq(pricingRules.active, true)));
    const [r] = await tx.insert(pricingRules).values({ countryCode: 'EG', name, config, active: true, createdBy: by(actor) }).returning();
    await log(tx, actor, 'pricing.activated', 'pricing_rule', r!.id, { name });
    return r!;
  });
}
export async function saveTrustPolicy(db: Database, actor: Actor, levels: { level: number; minScore: number; maxParcelValue: number; maxParcels: number; maxCashHeld: number }[]) {
  requireStaff(actor);
  const sorted = [...levels].sort((a, b) => a.level - b.level);
  if (sorted[0]?.minScore !== 0 || sorted.some((l, i) => i > 0 && l.minScore <= sorted[i - 1]!.minScore)) throw new AppError('invalid', { reason: 'scores_must_rise_from_zero' });
  await db.transaction(async (tx) => { await tx.delete(trustLevels); await tx.insert(trustLevels).values(sorted); await log(tx, actor, 'trust.policy', 'trust_policy', null, { levels: sorted }); });
  return sorted;
}
/** Marks a payout sent, or reverses it so the money returns to its owner's balance. */
export async function finishPayout(db: Database, actor: Actor, id: string, result: 'paid' | 'failed', providerRef: string | undefined, now = Date.now()) {
  requireStaff(actor, 'finance');
  return db.transaction(async (tx) => {
    const [p] = await tx.select().from(payouts).where(eq(payouts.id, id)).for('update');
    if (!p) throw new AppError('not_found');
    if (p.status === 'paid' || p.status === 'failed') throw new AppError('conflict');
    if (result === 'failed') await post(tx, reverse(payOut(p.id, p.accountKey, p.amount, p.currency)));
    const [done] = await tx.update(payouts).set({ status: result, providerRef: providerRef ?? null, paidAt: result === 'paid' ? new Date(now) : null }).where(eq(payouts.id, id)).returning();
    await log(tx, actor, `payout.${result}`, 'payout', id, { amount: p.amount });
    return { id: done!.id, status: done!.status };
  });
}
export async function setCompanyStatus(db: Database, actor: Actor, id: string, status: 'verified' | 'suspended' | 'pending') {
  requireStaff(actor, 'support');
  const [c] = await db.update(companies).set({ status }).where(eq(companies.id, id)).returning();
  if (!c) throw new AppError('not_found');
  await log(db, actor, `company.${status}`, 'company', id);
  return { id: c.id, status: c.status };
}
export async function setStaffRole(db: Database, actor: Actor, userId: string, staffRole: 'support' | 'finance' | 'admin' | null) {
  requireStaff(actor);
  if (userId === by(actor)) throw new AppError('forbidden', { reason: 'own_role' });
  const [u] = await db.update(users).set({ staffRole }).where(eq(users.id, userId)).returning();
  if (!u) throw new AppError('not_found');
  await log(db, actor, 'user.role', 'user', userId, { staffRole });
  return { id: u.id, staffRole: u.staffRole };
}

const tables = {
  shipments: { who: ['support', 'finance'], run: (db: Database, q: string) => db.select({ id: shipments.id, code: shipments.code, state: shipments.state, company: companies.name, category: shipments.category, size: shipments.size, cod: shipments.cod, deadline: shipments.deadline, createdAt: shipments.createdAt }).from(shipments).innerJoin(companies, eq(companies.id, shipments.companyId)).where(q ? or(ilike(shipments.code, `%${q}%`), ilike(companies.name, `%${q}%`)) : undefined).orderBy(desc(shipments.createdAt)).limit(200) },
  commuters: { who: ['support'], run: (db: Database, q: string) => db.select({ id: commuters.id, firstName: commuters.firstName, status: commuters.status, reliabilityBp: commuters.reliabilityBp, documents: sql<number>`(select count(*)::int from ${identityDocuments} d where d.commuter_id = ${commuters.id})`, createdAt: commuters.createdAt }).from(commuters).where(q ? ilike(commuters.firstName, `%${q}%`) : undefined).orderBy(desc(commuters.createdAt)).limit(200) },
  companies: { who: ['support', 'finance'], run: (db: Database, q: string) => db.select({ id: companies.id, kind: companies.kind, name: companies.name, industry: companies.industry, status: companies.status, parcels: sql<number>`(select count(*)::int from ${shipments} s where s.company_id = ${companies.id})`, createdAt: companies.createdAt }).from(companies).where(q ? ilike(companies.name, `%${q}%`) : undefined).orderBy(desc(companies.createdAt)).limit(200) },
  points: { who: ['support'], run: (db: Database) => db.select().from(points).orderBy(asc(points.areaId)).limit(500) },
  incidents: { who: ['support'], run: (db: Database) => db.select().from(incidents).orderBy(desc(incidents.createdAt)).limit(200) },
  claims: { who: ['support', 'finance'], run: (db: Database) => db.select().from(claims).orderBy(desc(claims.createdAt)).limit(200) },
  disputes: { who: ['support'], run: (db: Database) => db.select().from(disputes).orderBy(desc(disputes.createdAt)).limit(200) },
  appeals: { who: ['support'], run: (db: Database) => db.select({ id: trustEvents.id, commuterId: trustEvents.commuterId, reason: trustEvents.reason, appealText: trustEvents.appealText, appealStatus: trustEvents.appealStatus, createdAt: trustEvents.createdAt }).from(trustEvents).where(isNotNull(trustEvents.appealStatus)).orderBy(desc(trustEvents.createdAt)).limit(200) },
  cash: { who: ['finance'], run: (db: Database) => db.select().from(codCollections).orderBy(desc(codCollections.collectedAt)).limit(200) },
  payouts: { who: ['finance'], run: (db: Database) => db.select().from(payouts).orderBy(desc(payouts.createdAt)).limit(200) },
  ledger: { who: ['finance'], run: (db: Database, q: string) => db.select().from(ledgerEntries).where(q ? ilike(ledgerEntries.accountKey, `%${q}%`) : undefined).orderBy(desc(ledgerEntries.createdAt)).limit(300) },
  balances: { who: ['finance'], run: (db: Database) => db.select({ account: ledgerAccounts.key, balance: sql<string>`coalesce(sum(${ledgerEntries.amount}), 0)` }).from(ledgerAccounts).leftJoin(ledgerEntries, eq(ledgerEntries.accountKey, ledgerAccounts.key)).groupBy(ledgerAccounts.key).orderBy(asc(ledgerAccounts.key)) },
  pricing: { who: ['finance'], run: (db: Database) => db.select().from(pricingRules).orderBy(desc(pricingRules.createdAt)).limit(50) },
  'trust-levels': { who: [], run: (db: Database) => db.select().from(trustLevels).orderBy(asc(trustLevels.level)) },
  countries: { who: [], run: (db: Database) => db.select().from(countries).orderBy(asc(countries.code)) },
  leads: { who: ['support'], run: (db: Database) => db.select().from(leads).orderBy(desc(leads.createdAt)).limit(200) },
  testimonials: { who: ['support'], run: (db: Database) => db.select().from(testimonials).orderBy(desc(testimonials.createdAt)).limit(200) },
  users: { who: [], run: (db: Database, q: string) => db.select({ id: users.id, name: users.name, email: users.email, staffRole: users.staffRole, suspendedAt: users.suspendedAt, createdAt: users.createdAt }).from(users).where(q ? or(ilike(users.name, `%${q}%`), ilike(users.email, `%${q}%`)) : undefined).orderBy(desc(users.createdAt)).limit(200) },
  audit: { who: [], run: (db: Database) => db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(300) },
  events: { who: ['support'], run: (db: Database) => db.select().from(shipmentEvents).orderBy(desc(shipmentEvents.at)).limit(100) },
} satisfies Record<string, { who: ('support' | 'finance')[]; run: (db: Database, q: string) => Promise<unknown[]> }>;
export const adminTables = Object.keys(tables) as (keyof typeof tables)[];
/** An empty list of roles means administrators only. */
export async function adminList(db: Database, actor: Actor, table: keyof typeof tables, q = ''): Promise<unknown[]> {
  requireStaff(actor, ...tables[table].who);
  return tables[table].run(db, q.replace(/[%_\\]/g, '\\$&'));
}
