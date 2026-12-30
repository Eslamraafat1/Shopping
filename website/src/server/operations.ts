import { and, asc, count, desc, eq, gte, ilike, inArray, isNotNull, lte, ne, or, sql } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import type { Database } from '@/db/client';
import { areas, auditLogs, capacityRequests, carrierCompanies, claims, codCollections, commuters, companies, companyDocuments, companyMembers, countries, custodyRecords, conversations, lines, messages, plans, settings, disputes, identityDocuments, incidents, leads, ledgerAccounts, ledgerEntries, matchOffers, notifications, partnerShops, payouts, points, pricingRules, shipmentEvents, shipmentLegs, sealRequests, shipments, testimonials, tripInstances, trips, tripSchedules, trustEvents, trustLevels, users, workPreferences } from '@/db/schema';
import { accounts, reverse } from '@/engines/ledger';
import { matchOne } from '@/engines/matching';
import { priceShipment, type PricingRule } from '@/engines/pricing';
import { payOut } from '@/engines/settlement';
import { addDays, toWall } from '@/engines/time';
import { isStaff, requireCompany, requireStaff, type Actor } from './actor';
import { AppError } from './errors';
import { balanceOf, post } from './ledger';
import { abilities, planOf, requirePlan } from './plans';
import { matcherInputs, workPolicies } from './shipments';

const TZ = 'Africa/Cairo';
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
  const plan = await planOf(db, companyId), can = abilities(plan);
  const [[profile], requests, people, weekly] = await Promise.all([
    db.select().from(carrierCompanies).where(eq(carrierCompanies.companyId, companyId)),
    db.select({ id: capacityRequests.id, areaId: capacityRequests.areaId, nameAr: areas.nameAr, nameEn: areas.nameEn, startsOn: capacityRequests.startsOn, endsOn: capacityRequests.endsOn, dailyVolume: capacityRequests.dailyVolume, coveredDaily: capacityRequests.coveredDaily, status: capacityRequests.status }).from(capacityRequests).innerJoin(areas, eq(areas.id, capacityRequests.areaId)).where(eq(capacityRequests.companyId, companyId)).orderBy(desc(capacityRequests.createdAt)),
    db.select({ firstName: commuters.firstName, reliabilityBp: commuters.reliabilityBp, parcels: count() }).from(shipmentLegs).innerJoin(commuters, eq(commuters.id, shipmentLegs.commuterId)).where(eq(shipmentLegs.companyId, companyId)).groupBy(commuters.id, commuters.firstName, commuters.reliabilityBp).orderBy(desc(count())),
    db.select({ weekday: sql<number>`extract(dow from ${shipments.createdAt} at time zone 'Africa/Cairo')::int`.as('weekday'), n: count() }).from(shipments).where(and(eq(shipments.companyId, companyId), gte(shipments.createdAt, new Date(Date.now() - 28 * 86_400_000)))).groupBy(sql`weekday`),
  ]);
  if (!profile) throw new AppError('forbidden');
  // An honest forecast: the average of the last four weeks, by weekday.
  return { serviceAreaIds: profile.serviceAreaIds, whiteLabel: profile.whiteLabel, requests, people, can, forecast: can.forecast ? Array.from({ length: 7 }, (_, d) => ({ weekday: d, parcels: Math.round(((weekly.find((w) => w.weekday === d)?.n ?? 0) / 4) * 10) / 10 })) : null };
}
const MAX_DAYS = 92;
/**
 * Covered capacity is counted from trips that really end in the area on each asked day, not promised.
 * Days beyond the planned dates are read from the weekly schedule, so a request for next month gets the same honest answer.
 */
export async function requestCapacity(db: Database, actor: Actor, companyId: string, input: { areaId: string; startsOn: string; endsOn: string; dailyVolume: number }, now = Date.now()) {
  requireCompany(actor, companyId);
  const [c] = await db.select().from(carrierCompanies).where(eq(carrierCompanies.companyId, companyId));
  if (!c) throw new AppError('forbidden');
  await requirePlan(db, companyId, 'capacity', now);
  const today = toWall(now, TZ);
  if (input.startsOn < today.date) throw new AppError('invalid', { field: 'startsOn' });
  if (input.endsOn < input.startsOn || input.endsOn > addDays(input.startsOn, MAX_DAYS - 1)) throw new AppError('invalid', { field: 'endsOn', maxDays: MAX_DAYS });
  const going = await db.select({ tripId: trips.id, commuterId: trips.commuterId, weekday: tripSchedules.weekday, departsAt: tripSchedules.departsAt, daysOff: workPreferences.daysOff }).from(trips)
    .innerJoin(tripSchedules, eq(tripSchedules.tripId, trips.id)).innerJoin(commuters, eq(commuters.id, trips.commuterId)).leftJoin(workPreferences, eq(workPreferences.commuterId, trips.commuterId))
    .where(and(eq(trips.toAreaId, input.areaId), eq(trips.status, 'active'), eq(commuters.status, 'verified'), sql`coalesce(${workPreferences.paused}, false) = false`));
  // A planned trip that already carries something, or was skipped, is not free that day.
  const taken = new Set((going.length === 0 ? [] : await db.select({ tripId: tripInstances.tripId, date: tripInstances.date }).from(tripInstances)
    .where(and(inArray(tripInstances.tripId, going.map((g) => g.tripId)), gte(tripInstances.date, input.startsOn), lte(tripInstances.date, input.endsOn), or(ne(tripInstances.usedUnits, 0), ne(tripInstances.status, 'planned'))))).map((t) => `${t.tripId}/${t.date}`));
  const days: number[] = [];
  for (let date = input.startsOn; date <= input.endsOn; date = addDays(date, 1)) {
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    const free = going.filter((g) => g.weekday === weekday && !g.daysOff?.includes(date) && !taken.has(`${g.tripId}/${date}`) && (date > today.date || g.departsAt > today.time)).length;
    days.push(Math.min(input.dailyVolume, free));
  }
  // The average is what a day can really carry; "covered" means every single day is.
  const coveredDaily = Math.floor(days.reduce((n, d) => n + d, 0) / days.length), whole = days.every((d) => d >= input.dailyVolume);
  const [r] = await db.insert(capacityRequests).values({ companyId, ...input, coveredDaily, status: whole ? 'covered' : days.some((d) => d > 0) ? 'partly_covered' : 'open' }).returning();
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
/** The last 24 hours by Cairo hour, and the latest movements. No names of people: a code, a company and a place. */
export async function pulse(db: Database, actor: Actor, now = Date.now()) {
  requireStaff(actor, 'support', 'finance');
  const since = new Date(now - 86_400_000), hour = (c: AnyPgColumn) => sql<number>`extract(hour from ${c} at time zone 'Africa/Cairo')::int`;
  const [made, done, trips_, events] = await Promise.all([
    db.select({ h: hour(shipments.createdAt).as('h'), n: count() }).from(shipments).where(gte(shipments.createdAt, since)).groupBy(sql`h`),
    db.select({ h: hour(shipments.deliveredAt).as('h'), n: count() }).from(shipments).where(gte(shipments.deliveredAt, since)).groupBy(sql`h`),
    db.select({ h: hour(tripInstances.departsAt).as('h'), n: count() }).from(tripInstances).where(and(eq(tripInstances.status, 'planned'), gte(tripInstances.departsAt, new Date(now)), sql`${tripInstances.departsAt} < ${new Date(now + 86_400_000).toISOString()}::timestamptz`)).groupBy(sql`h`),
    db.select({ id: shipmentEvents.id, state: shipmentEvents.toState, at: shipmentEvents.at, code: shipments.code, company: companies.name, areaId: points.areaId }).from(shipmentEvents).innerJoin(shipments, eq(shipments.id, shipmentEvents.shipmentId)).innerJoin(companies, eq(companies.id, shipments.companyId)).innerJoin(points, eq(points.id, shipments.destinationPointId)).orderBy(desc(shipmentEvents.at)).limit(14),
  ]);
  const at = (rows: { h: number; n: number }[], h: number): number => rows.find((x) => x.h === h)?.n ?? 0;
  return { hours: Array.from({ length: 24 }, (_, h) => ({ h, made: at(made, h), done: at(done, h), trips: at(trips_, h) })), events };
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
  const [was] = await db.select({ verifiedAt: companies.verifiedAt, isDemo: companies.isDemo }).from(companies).where(eq(companies.id, id));
  if (!was) throw new AppError('not_found');
  // The first time, somebody has to have shown who they are. Papers are deleted later, so a company verified once can be reopened.
  if (status === 'verified' && !was.verifiedAt && !was.isDemo) {
    const [paper] = await db.select({ id: companyDocuments.id }).from(companyDocuments).where(and(eq(companyDocuments.companyId, id), inArray(companyDocuments.kind, ['commercial_register', 'owner_id']))).limit(1);
    if (!paper) throw new AppError('conflict', { reason: 'no_paper' });
  }
  if (status === 'verified') await db.update(companyDocuments).set({ status: 'accepted' }).where(and(eq(companyDocuments.companyId, id), eq(companyDocuments.status, 'pending')));
  const [c] = await db.update(companies).set({ status, ...(status === 'verified' && !was.verifiedAt ? { verifiedAt: new Date() } : {}) }).where(eq(companies.id, id)).returning();
  if (!c) throw new AppError('not_found');
  if (status === 'verified' && !was.verifiedAt) {
    const team = await db.select({ userId: companyMembers.userId }).from(companyMembers).where(eq(companyMembers.companyId, id));
    if (team.length > 0) await db.insert(notifications).values(team.map((m) => ({ userId: m.userId, kind: 'company_verified', data: { companyId: id } })));
  }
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

const codeOf = (c: AnyPgColumn) => sql<string | null>`(select code from shipments where id = ${c})`;
const nameOf = (c: AnyPgColumn) => sql<string | null>`(select name from companies where id = ${c})`;
const tables = {
  shipments: { who: ['support', 'finance'], run: (db: Database, q: string) => db.select({ id: shipments.id, code: shipments.code, state: shipments.state, company: companies.name, category: shipments.category, size: shipments.size, cod: shipments.cod, deadline: shipments.deadline, createdAt: shipments.createdAt }).from(shipments).innerJoin(companies, eq(companies.id, shipments.companyId)).where(q ? or(ilike(shipments.code, `%${q}%`), ilike(companies.name, `%${q}%`)) : undefined).orderBy(desc(shipments.createdAt)).limit(200) },
  commuters: { who: ['support'], run: (db: Database, q: string) => db.select({ id: commuters.id, firstName: commuters.firstName, status: commuters.status, reliabilityBp: commuters.reliabilityBp, documents: sql<number>`(select count(*)::int from ${identityDocuments} d where d.commuter_id = commuters.id)`, createdAt: commuters.createdAt }).from(commuters).where(q ? ilike(commuters.firstName, `%${q}%`) : undefined).orderBy(desc(commuters.createdAt)).limit(200) },
  companies: { who: ['support', 'finance'], run: (db: Database, q: string) => db.select({ id: companies.id, kind: companies.kind, name: companies.name, industry: companies.industry, status: companies.status, papers: sql<number>`(select count(*)::int from ${companyDocuments} d where d.company_id = companies.id)`, parcels: sql<number>`(select count(*)::int from ${shipments} s where s.company_id = companies.id)`, createdAt: companies.createdAt }).from(companies).where(q ? ilike(companies.name, `%${q}%`) : undefined).orderBy(desc(companies.createdAt)).limit(200) },
  points: { who: ['support'], run: (db: Database) => db.select().from(points).orderBy(asc(points.areaId)).limit(500) },
  incidents: { who: ['support'], run: (db: Database) => db.select({ id: incidents.id, kind: incidents.kind, severity: incidents.severity, details: incidents.details, signals: incidents.signals, status: incidents.status, resolution: incidents.resolution, createdAt: incidents.createdAt, shipmentId: incidents.shipmentId, code: codeOf(incidents.shipmentId), company: nameOf(incidents.companyId),
    // What support needs to judge a report: whether a commuter made it, and whether one had the parcel.
    byCommuter: sql<boolean>`exists (select 1 from commuters c where c.user_id = incidents.reported_by)`, carrier: sql<string | null>`(select c.first_name from custody_records r join commuters c on c.id = r.to_id where r.shipment_id = incidents.shipment_id and r.to_kind = 'commuter' order by r.position desc limit 1)` }).from(incidents).orderBy(desc(incidents.createdAt)).limit(200) },
  claims: { who: ['support', 'finance'], run: (db: Database) => db.select({ id: claims.id, amount: claims.amount, approvedAmount: claims.approvedAmount, reason: claims.reason, status: claims.status, createdAt: claims.createdAt, shipmentId: claims.shipmentId, code: codeOf(claims.shipmentId), company: nameOf(claims.companyId) }).from(claims).orderBy(desc(claims.createdAt)).limit(200) },
  disputes: { who: ['support'], run: (db: Database) => db.select({ id: disputes.id, openedByKind: disputes.openedByKind, subject: disputes.subject, status: disputes.status, outcome: disputes.outcome, createdAt: disputes.createdAt, shipmentId: disputes.shipmentId, code: codeOf(disputes.shipmentId) }).from(disputes).orderBy(desc(disputes.createdAt)).limit(200) },
  appeals: { who: ['support'], run: (db: Database) => db.select({ id: trustEvents.id, commuterId: trustEvents.commuterId, firstName: sql<string>`(select first_name from commuters where id = ${trustEvents.commuterId})`, reason: trustEvents.reason, appealText: trustEvents.appealText, appealStatus: trustEvents.appealStatus, createdAt: trustEvents.createdAt }).from(trustEvents).where(isNotNull(trustEvents.appealStatus)).orderBy(desc(trustEvents.createdAt)).limit(200) },
  cash: { who: ['finance'], run: (db: Database) => db.select({ id: codCollections.id, shipmentId: codCollections.shipmentId, code: codeOf(codCollections.shipmentId), company: nameOf(codCollections.companyId), holder: sql<string>`coalesce((select first_name from commuters where id = ${codCollections.commuterId}), (select name_ar from points where id = ${codCollections.pointId}))`, holderKind: sql<'commuter' | 'point'>`case when ${codCollections.commuterId} is null then 'point' else 'commuter' end`, amount: codCollections.amount, status: codCollections.status, collectedAt: codCollections.collectedAt, depositedAt: codCollections.depositedAt }).from(codCollections).orderBy(desc(codCollections.collectedAt)).limit(200) },
  payouts: { who: ['finance'], run: (db: Database) => db.select({ id: payouts.id, to: sql<string>`coalesce((select first_name from commuters where id = ${payouts.commuterId}), (select name from companies where id = ${payouts.companyId}), ${payouts.accountKey})`, kind: sql<'commuter' | 'company' | 'point'>`split_part(${payouts.accountKey}, ':', 1)`, amount: payouts.amount, status: payouts.status, provider: payouts.provider, providerRef: payouts.providerRef, createdAt: payouts.createdAt, paidAt: payouts.paidAt }).from(payouts).orderBy(desc(payouts.createdAt)).limit(200) },
  ledger: { who: ['finance'], run: (db: Database, q: string) => db.select().from(ledgerEntries).where(q ? ilike(ledgerEntries.accountKey, `%${q}%`) : undefined).orderBy(desc(ledgerEntries.createdAt)).limit(300) },
  balances: { who: ['finance'], run: (db: Database) => db.select({ account: ledgerAccounts.key, balance: sql<string>`coalesce(sum(${ledgerEntries.amount}), 0)` }).from(ledgerAccounts).leftJoin(ledgerEntries, eq(ledgerEntries.accountKey, ledgerAccounts.key)).groupBy(ledgerAccounts.key).orderBy(asc(ledgerAccounts.key)) },
  pricing: { who: ['finance'], run: (db: Database) => db.select().from(pricingRules).orderBy(desc(pricingRules.createdAt)).limit(50) },
  'trust-levels': { who: [], run: (db: Database) => db.select().from(trustLevels).orderBy(asc(trustLevels.level)) },
  areas: { who: ['support'], run: (db: Database) => db.select().from(areas).orderBy(asc(areas.slug)) },
  lines: { who: ['support'], run: (db: Database) => db.select().from(lines).orderBy(asc(lines.slug)) },
  plans: { who: ['finance'], run: (db: Database) => db.select().from(plans).orderBy(asc(plans.monthlyPrice)) },
  shops: { who: ['support'], run: (db: Database) => db.select({ id: partnerShops.id, pointId: partnerShops.pointId, nameAr: points.nameAr, nameEn: points.nameEn, operator: users.email, shelfCapacity: partnerShops.shelfCapacity, status: partnerShops.status }).from(partnerShops).innerJoin(points, eq(points.id, partnerShops.pointId)).innerJoin(users, eq(users.id, partnerShops.operatorUserId)) },
  support: { who: ['support'], run: (db: Database) => db.select({ id: conversations.id, subject: conversations.subject, status: conversations.status, createdAt: conversations.createdAt, last: sql<string>`(select body from ${messages} m where m.conversation_id = conversations.id order by m.created_at desc limit 1)` }).from(conversations).where(eq(conversations.kind, 'support')).orderBy(desc(conversations.createdAt)).limit(200) },
  documents: { who: ['support'], run: (db: Database, q: string) => db.select({ id: identityDocuments.id, commuterId: identityDocuments.commuterId, kind: identityDocuments.kind, status: identityDocuments.status, createdAt: identityDocuments.createdAt, deleteAfter: identityDocuments.deleteAfter }).from(identityDocuments).where(q ? eq(identityDocuments.commuterId, q) : undefined).orderBy(desc(identityDocuments.createdAt)).limit(200) },
  papers: { who: ['support'], run: (db: Database, q: string) => db.select({ id: companyDocuments.id, companyId: companyDocuments.companyId, kind: companyDocuments.kind, status: companyDocuments.status, createdAt: companyDocuments.createdAt, deleteAfter: companyDocuments.deleteAfter }).from(companyDocuments).where(q ? eq(companyDocuments.companyId, q) : undefined).orderBy(desc(companyDocuments.createdAt)).limit(200) },
  'seal-requests': { who: ['support'], run: (db: Database) => db.select({ id: sealRequests.id, companyId: sealRequests.companyId, company: companies.name, companyStatus: companies.status, quantity: sealRequests.quantity, status: sealRequests.status, firstNumber: sealRequests.firstNumber, lastNumber: sealRequests.lastNumber, createdAt: sealRequests.createdAt }).from(sealRequests).innerJoin(companies, eq(companies.id, sealRequests.companyId)).orderBy(desc(sealRequests.createdAt)).limit(200) },
  capacity: { who: ['support'], run: (db: Database) => db.select({ id: capacityRequests.id, company: companies.name, areaAr: areas.nameAr, areaEn: areas.nameEn, startsOn: capacityRequests.startsOn, endsOn: capacityRequests.endsOn, dailyVolume: capacityRequests.dailyVolume, coveredDaily: capacityRequests.coveredDaily, status: capacityRequests.status }).from(capacityRequests).innerJoin(companies, eq(companies.id, capacityRequests.companyId)).innerJoin(areas, eq(areas.id, capacityRequests.areaId)).orderBy(desc(capacityRequests.createdAt)).limit(200) },
  countries: { who: [], run: (db: Database) => db.select().from(countries).orderBy(asc(countries.code)) },
  leads: { who: ['support'], run: (db: Database) => db.select().from(leads).orderBy(desc(leads.createdAt)).limit(200) },
  testimonials: { who: ['support'], run: (db: Database) => db.select().from(testimonials).orderBy(desc(testimonials.createdAt)).limit(200) },
  users: { who: [], run: (db: Database, q: string) => db.select({ id: users.id, name: users.name, email: users.email, staffRole: users.staffRole, suspendedAt: users.suspendedAt, createdAt: users.createdAt }).from(users).where(q ? or(ilike(users.name, `%${q}%`), ilike(users.email, `%${q}%`)) : undefined).orderBy(desc(users.createdAt)).limit(200) },
  audit: { who: [], run: (db: Database) => db.select({ id: auditLogs.id, who: sql<string | null>`(select email from users where id = ${auditLogs.actorId})`, action: auditLogs.action, targetKind: auditLogs.targetKind, targetId: auditLogs.targetId, data: auditLogs.data, createdAt: auditLogs.createdAt }).from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(300) },
  events: { who: ['support'], run: (db: Database) => db.select().from(shipmentEvents).orderBy(desc(shipmentEvents.at)).limit(100) },
} satisfies Record<string, { who: ('support' | 'finance')[]; run: (db: Database, q: string) => Promise<unknown[]> }>;
export type AdminRow<K extends keyof typeof tables> = Awaited<ReturnType<(typeof tables)[K]['run']>>[number];
export const adminTables = Object.keys(tables) as (keyof typeof tables)[];
/** An empty list of roles means administrators only. */
export async function adminList(db: Database, actor: Actor, table: keyof typeof tables, q = ''): Promise<unknown[]> {
  requireStaff(actor, ...tables[table].who);
  return tables[table].run(db, q.replace(/[%_\\]/g, '\\$&'));
}

// ---------- what the owner edits ----------
export async function analytics(db: Database, actor: Actor, now = Date.now()) {
  requireStaff(actor, 'support', 'finance');
  const since = new Date(now - 30 * 86_400_000);
  const day = (c: unknown) => sql<string>`to_char(${c} at time zone 'Africa/Cairo', 'YYYY-MM-DD')`;
  const [created, delivered, revenue, byCategory, relay, people] = await Promise.all([
    db.select({ day: day(shipments.createdAt).as('day'), n: count() }).from(shipments).where(gte(shipments.createdAt, since)).groupBy(sql`day`).orderBy(sql`day`),
    db.select({ day: day(shipments.deliveredAt).as('day'), n: count(), onTime: sql<number>`count(*) filter (where ${shipments.deliveredAt} <= ${shipments.deadline})::int` }).from(shipments).where(gte(shipments.deliveredAt, since)).groupBy(sql`day`).orderBy(sql`day`),
    db.select({ day: day(ledgerEntries.createdAt).as('day'), n: sql<string>`-sum(${ledgerEntries.amount})` }).from(ledgerEntries).where(and(eq(ledgerEntries.accountKey, accounts.revenue), gte(ledgerEntries.createdAt, since))).groupBy(sql`day`).orderBy(sql`day`),
    db.select({ category: shipments.category, n: count() }).from(shipments).where(gte(shipments.createdAt, since)).groupBy(shipments.category).orderBy(desc(count())),
    db.select({ n: sql<number>`count(distinct ${shipmentLegs.shipmentId})::int` }).from(shipmentLegs).where(eq(shipmentLegs.position, 1)),
    db.select({ status: commuters.status, n: count() }).from(commuters).groupBy(commuters.status),
  ]);
  return { created, delivered, revenue: revenue.map((r) => ({ day: r.day, amount: Number(r.n) })), byCategory, relayParcels: relay[0]!.n, commuters: Object.fromEntries(people.map((p) => [p.status, p.n])) };
}
export async function savePoint(db: Database, actor: Actor, id: string, v: Omit<typeof points.$inferInsert, 'id'>) {
  requireStaff(actor, 'support');
  const [p] = id === 'new' ? await db.insert(points).values(v).returning() : await db.update(points).set(v).where(eq(points.id, id)).returning();
  if (!p) throw new AppError('not_found');
  await log(db, actor, id === 'new' ? 'point.created' : 'point.changed', 'point', p.id, { ...v });
  return p;
}
export async function saveArea(db: Database, actor: Actor, id: string, v: Partial<typeof areas.$inferInsert> & { slug: string; nameAr: string; nameEn: string; lat: number; lng: number }) {
  requireStaff(actor);
  const [city] = await db.select({ id: areas.cityId }).from(areas).limit(1);
  const [a] = id === 'new' ? await db.insert(areas).values({ ...v, cityId: v.cityId ?? city!.id }).returning() : await db.update(areas).set(v).where(eq(areas.id, id)).returning();
  if (!a) throw new AppError('not_found');
  await log(db, actor, 'area.saved', 'area', a.id, { ...v });
  return a;
}
export async function saveLine(db: Database, actor: Actor, id: string, v: { nameAr: string; nameEn: string; published: boolean; content: { ar: string; en: string } | null }) {
  requireStaff(actor);
  // A page with nothing to say must not reach a search engine.
  if (v.published && (!v.content || v.content.ar.length < 200 || v.content.en.length < 200)) throw new AppError('invalid', { field: 'content', reason: 'too_short_to_publish' });
  const [l] = await db.update(lines).set({ ...v, updatedAt: new Date() }).where(eq(lines.id, id)).returning();
  if (!l) throw new AppError('not_found');
  await log(db, actor, 'line.saved', 'line', id, { published: v.published });
  return l;
}
export async function savePlan(db: Database, actor: Actor, id: string, v: { nameAr: string; nameEn: string; monthlyPrice: number; discountBp: number; active: boolean }) {
  requireStaff(actor, 'finance');
  const [p] = await db.update(plans).set(v).where(eq(plans.id, id)).returning();
  if (!p) throw new AppError('not_found');
  await log(db, actor, 'plan.saved', 'plan', id, v);
  return p;
}
export async function saveTestimonial(db: Database, actor: Actor, id: string, v: Omit<typeof testimonials.$inferInsert, 'id' | 'createdAt'>) {
  requireStaff(actor, 'support');
  if (v.published && !v.consentNote) throw new AppError('invalid', { field: 'consentNote', reason: 'consent_required' });
  const [t] = id === 'new' ? await db.insert(testimonials).values(v).returning() : await db.update(testimonials).set(v).where(eq(testimonials.id, id)).returning();
  if (!t) throw new AppError('not_found');
  await log(db, actor, 'testimonial.saved', 'testimonial', t.id, { published: v.published ?? false });
  return t;
}
export async function deleteTestimonial(db: Database, actor: Actor, id: string): Promise<void> {
  requireStaff(actor, 'support');
  if ((await db.delete(testimonials).where(eq(testimonials.id, id)).returning({ id: testimonials.id })).length === 0) throw new AppError('not_found');
  await log(db, actor, 'testimonial.deleted', 'testimonial', id);
}
export async function saveCountry(db: Database, actor: Actor, code: string, v: { live: boolean; transportModes: string[]; identityDocuments: string[] }) {
  requireStaff(actor);
  const [c] = await db.update(countries).set(v).where(eq(countries.code, code)).returning();
  if (!c) throw new AppError('not_found');
  await log(db, actor, 'country.saved', 'country', code, v);
  return c;
}
export async function setLeadStatus(db: Database, actor: Actor, id: string, status: 'new' | 'contacted' | 'closed') {
  requireStaff(actor, 'support');
  const [l] = await db.update(leads).set({ status }).where(eq(leads.id, id)).returning();
  if (!l) throw new AppError('not_found');
  return { id, status: l.status };
}
/** Suspending is reversible and always made by a person. */
export async function suspendUser(db: Database, actor: Actor, id: string, suspended: boolean) {
  requireStaff(actor);
  if (id === by(actor)) throw new AppError('forbidden', { reason: 'own_account' });
  const [u] = await db.update(users).set({ suspendedAt: suspended ? new Date() : null }).where(eq(users.id, id)).returning();
  if (!u) throw new AppError('not_found');
  await log(db, actor, suspended ? 'user.suspended' : 'user.restored', 'user', id);
  return { id, suspendedAt: u.suspendedAt };
}
export async function saveShop(db: Database, actor: Actor, i: { pointId: string; operatorEmail: string; shelfCapacity: number; status: 'applied' | 'active' | 'paused' }) {
  requireStaff(actor, 'support');
  const [u] = await db.select({ id: users.id }).from(users).where(eq(users.email, i.operatorEmail.toLowerCase()));
  if (!u) throw new AppError('invalid', { field: 'operatorEmail' });
  const row = { operatorUserId: u.id, shelfCapacity: i.shelfCapacity, status: i.status };
  const [s] = await db.insert(partnerShops).values({ pointId: i.pointId, ...row }).onConflictDoUpdate({ target: partnerShops.pointId, set: row }).returning();
  await db.update(points).set({ kind: 'partner_shop' }).where(eq(points.id, i.pointId));
  await log(db, actor, 'shop.saved', 'partner_shop', s!.id, row);
  return s!;
}
export async function readSettings(db: Database, actor: Actor) {
  requireStaff(actor, 'support', 'finance');
  const rows = await db.select().from(settings);
  return { ...Object.fromEntries(rows.map((r) => [r.key, r.value])), work_policies: await workPolicies(db) };
}
export async function saveSetting(db: Database, actor: Actor, key: string, value: unknown) {
  requireStaff(actor);
  await db.insert(settings).values({ key, value, updatedBy: by(actor) }).onConflictDoUpdate({ target: settings.key, set: { value, updatedBy: by(actor), updatedAt: new Date() } });
  await log(db, actor, 'setting.saved', 'setting', key, { value });
  return value;
}
/** Which outside services are connected. Names of missing keys only, never values. */
export function systemStatus(actor: Actor) {
  requireStaff(actor);
  const keys = { payments: ['PAYMENT_DRIVER'], payouts: ['PAYOUT_DRIVER'], sms: ['SMS_DRIVER'], whatsapp: ['WHATSAPP_DRIVER'], calls: ['CALL_DRIVER'], email: ['EMAIL_DRIVER'], push: ['PUSH_DRIVER'], storage: ['STORAGE_DRIVER'], database: ['DATABASE_URL'], jobs: ['CRON_SECRET'], secret: ['APP_SECRET'] };
  return { items: Object.entries(keys).map(([name, env]) => ({ name, env, connected: env.some((k) => { const v = process.env[k]; return Boolean(v) && v !== 'local' && v !== 'console' && v !== 'manual'; }) })) };
}
/** The control-room map: where parcels wait and where people travel, by area. */
export async function networkMap(db: Database, actor: Actor, now = Date.now()) {
  requireStaff(actor, 'support', 'finance');
  const [all, waiting, moving, trips_] = await Promise.all([
    db.select({ id: areas.id, slug: areas.slug, nameAr: areas.nameAr, nameEn: areas.nameEn, lat: areas.lat, lng: areas.lng, live: areas.live }).from(areas),
    db.select({ id: points.areaId, n: count() }).from(shipments).innerJoin(points, eq(points.id, shipments.originPointId)).where(eq(shipments.state, 'matching')).groupBy(points.areaId),
    db.select({ id: points.areaId, n: count() }).from(shipments).innerJoin(points, eq(points.id, shipments.destinationPointId)).where(inArray(shipments.state, ['picked_up', 'in_transit', 'ready_for_handover'])).groupBy(points.areaId),
    db.execute(sql`select t.from_area_id as "from", t.to_area_id as "to", count(*)::int as n from trip_instances i join trips t on t.id = i.trip_id where i.status = 'planned' and i.departs_at > ${new Date(now).toISOString()}::timestamptz and i.departs_at < ${new Date(now + 86_400_000).toISOString()}::timestamptz group by 1, 2`),
  ]);
  return { areas: all.map((a) => ({ ...a, waiting: waiting.find((w) => w.id === a.id)?.n ?? 0, moving: moving.find((w) => w.id === a.id)?.n ?? 0 })), flows: (trips_ as unknown as { rows: { from: string; to: string; n: number }[] }).rows };
}
