import { and, asc, desc, eq, gt, inArray, isNull, lte, ne, notInArray, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Database, Tx } from '@/db/client';
import {
  areas, availability, blocks, codCollections, commuters, companies, companyMembers, custodyRecords, incidents, matchOffers, networkMembers, notifications, partnerShops,
  pickupAddresses, points, pricingRules, privateNetworks, seals, shipmentEvents, shipmentLegs, shipments, settings as platformSettings, tripInstances,
  trustEvents, trustLevels, trips, webhookDeliveries, webhooks, workPreferences,
} from '@/db/schema';
import { createShipmentSchema, handoverSchema, prohibited, sealSchema, type CreateShipment, type Handover } from '@/contract/shipments';
import { handOver, holder, type CustodyRecord, type Party } from '@/engines/custody';
import { distanceMeters, type LatLng } from '@/engines/geo';
import { accounts } from '@/engines/ledger';
import { matchTrips, type Match, type MatchShipment, type MatchTrip } from '@/engines/matching';
import { allocate, money } from '@/engines/money';
import { sizeUnits, type WorkMode } from '@/engines/parcel';
import { toE164 } from '@/engines/phone';
import { defaultPricing, networkPrice, priceShipment, type Price } from '@/engines/pricing';
import { servicePromise, type ServicePromise } from '@/engines/promise';
import { planRelay, type RelayPoint } from '@/engines/relay';
import { cashCollected, cashDeposited, settleShipment } from '@/engines/settlement';
import { canTransition, transition, type ShipmentState } from '@/engines/shipment-state';
import { addDays, fromWall, HOUR, MINUTE, toWall } from '@/engines/time';
import { checkTrustLimits, defaultTrustPolicy, evaluateTrust, type TrustEvent, type TrustLevel } from '@/engines/trust';
import { activeMode } from '@/engines/work-modes';
import { askNow, isStaged, LAST_STAGE, STAGE_MIN, stageAt, type NetworkPerson, type NetworkRules } from '@/engines/network-order';
import { belongsTo, isStaff, requireCommuter, requireCompany, requireStaff, type Actor } from './actor';
import { fingerprint, randomCode, randomDigits, safeEqual, seal, stepCode, unseal } from './crypto';
import { AppError } from './errors';
import { balanceOf, post, reserved } from './ledger';
import { limits } from './limits';
import { allows, planOf } from './plans';
import { hit } from './rate-limit';
import { upcomingInstances } from './trips';
import { addTrust, cashIsLate } from './trust';

type Db = Database | Tx;
export type Shipment = typeof shipments.$inferSelect;
type Leg = typeof shipmentLegs.$inferSelect;
const OFFERS_PER_LEG = 5;
const TZ = 'Africa/Cairo';
/** A later relay leg can still change hands while the parcel is already on its way. */
const UNDER_WAY: readonly ShipmentState[] = ['sealed', 'picked_up', 'in_transit', 'ready_for_handover'];

// ---------- state ----------

const actorColumns = (a: Actor): { actorKind: 'user' | 'api_key' | 'system'; actorId: string | null } =>
  a.kind === 'user' ? { actorKind: 'user', actorId: a.userId } : a.kind === 'api_key' ? { actorKind: 'api_key', actorId: a.keyId } : { actorKind: 'system', actorId: null };

/** The only function that changes a shipment's state. It logs the change and queues webhooks. */
async function move(tx: Tx, s: Shipment, to: ShipmentState, actor: Actor, data: Record<string, unknown> = {}, extra: Partial<Shipment> = {}): Promise<Shipment> {
  transition(s.state, to);
  const [row] = await tx.update(shipments).set({ ...extra, state: to }).where(and(eq(shipments.id, s.id), eq(shipments.state, s.state))).returning();
  if (!row) throw new AppError('conflict');
  // clock_timestamp keeps several moves inside one transaction in order.
  await tx.insert(shipmentEvents).values({ shipmentId: s.id, companyId: s.companyId, fromState: s.state, toState: to, ...actorColumns(actor), data, at: sql`clock_timestamp()` });
  const hooks = await tx.select().from(webhooks).where(and(eq(webhooks.companyId, s.companyId), eq(webhooks.active, true)));
  const event = `shipment.${to}`;
  const due = hooks.filter((h) => h.events.includes(event) || h.events.includes('*'));
  // Test parcels always answer, so a connection can be built before paying for it.
  if (due.length > 0 && (s.testMode || allows(await planOf(tx, s.companyId), 'api'))) {
    await tx.insert(webhookDeliveries).values(due.map((h) => ({
      webhookId: h.id, companyId: s.companyId, event, payload: { event, shipmentId: s.id, code: s.code, reference: s.reference, state: to, testMode: s.testMode },
    })));
  }
  if (!s.testMode) await tell(tx, row, actor);
  return row;
}
/** Only what someone is waiting for: a parcel to seal, a decision to make, the answer to one. */
async function tell(tx: Tx, s: Shipment, actor: Actor): Promise<void> {
  const me = actor.kind === 'user' ? actor.userId : '';
  if (s.state === 'matched' || s.state === 'handover_failed') {
    const team = await tx.select({ userId: companyMembers.userId }).from(companyMembers).where(eq(companyMembers.companyId, s.companyId));
    // One unread notice of a kind is enough: a busy shop is not told a hundred times that parcels wait for a seal.
    const told = new Set((await tx.select({ userId: notifications.userId }).from(notifications).where(and(eq(notifications.kind, s.state), isNull(notifications.readAt), sql`${notifications.data}->>'companyId' = ${s.companyId}`))).map((n) => n.userId));
    const to = team.filter((m) => m.userId !== me && !told.has(m.userId));
    if (to.length > 0) await tx.insert(notifications).values(to.map((m) => ({ userId: m.userId, kind: s.state, data: { companyId: s.companyId, shipmentId: s.id } })));
    return;
  }
  const [kind, status] = s.state === 'sealed' ? ['sealed', 'accepted'] as const : s.state === 'rescheduled' ? ['try_again', 'carrying'] as const : s.state === 'returning' ? ['bring_back', 'carrying'] as const : [null, null];
  if (kind) await tellCarrier(tx, s.id, status, kind, me);
}
async function tellCarrier(tx: Tx, shipmentId: string, status: 'accepted' | 'carrying', kind: string, except = ''): Promise<void> {
  const [next] = await tx.select({ userId: commuters.userId }).from(shipmentLegs).innerJoin(commuters, eq(commuters.id, shipmentLegs.commuterId)).where(and(eq(shipmentLegs.shipmentId, shipmentId), eq(shipmentLegs.status, status))).orderBy(asc(shipmentLegs.position)).limit(1);
  if (next && next.userId !== except) await tx.insert(notifications).values({ userId: next.userId, kind, data: { shipmentId } });
}

async function lock(tx: Tx, id: string): Promise<Shipment> {
  const [s] = await tx.select().from(shipments).where(eq(shipments.id, id)).for('update');
  if (!s) throw new AppError('not_found');
  return s;
}
const legsOf = (db: Db, id: string): Promise<Leg[]> =>
  db.select().from(shipmentLegs).where(eq(shipmentLegs.shipmentId, id)).orderBy(asc(shipmentLegs.position));
async function chainOf(db: Db, id: string): Promise<CustodyRecord[]> {
  const rows = await db.select().from(custodyRecords).where(eq(custodyRecords.shipmentId, id)).orderBy(asc(custodyRecords.position));
  return rows.map((r) => ({ from: { kind: r.fromKind, id: r.fromId }, to: { kind: r.toKind, id: r.toId }, sealNumber: r.sealNumber, at: r.occurredAt.getTime(), pointId: r.pointId, clientKey: r.clientKey }));
}

// ---------- creation ----------

type Point = typeof points.$inferSelect;
async function priceFor(db: Database, company: typeof companies.$inferSelect, input: { size: 'S' | 'M' | 'L'; mode: WorkMode; cod: number }, origin: Point, destination: Point, now: number): Promise<Price> {
  const [rule] = await db.select().from(pricingRules).where(and(eq(pricingRules.countryCode, company.country), eq(pricingRules.active, true))).orderBy(desc(pricingRules.createdAt)).limit(1);
  const plan = await planOf(db, company.id, now);
  const [network] = allows(plan, 'network') ? await db.select().from(privateNetworks).where(eq(privateNetworks.companyId, company.id)).limit(1) : [];
  const own = network?.payoutOverride ?? undefined;
  const price = priceShipment(rule ? { ...rule.config, id: rule.id } : defaultPricing, {
    size: input.size, mode: input.mode, cod: input.cod, km: (distanceMeters(origin, destination) * 1.3) / 1000,
    pointCount: [origin, destination].filter((p) => p.kind === 'partner_shop').length, planDiscountBp: plan.discountBp,
    // With "my network only" nobody else can carry it, so the fixed pay is the price.
    ...(own !== undefined && company.settings.networkMode === 'private' ? { privatePayout: own } : {}),
  });
  return own === undefined ? price : { ...price, networkPayout: own };
}
/** The exact price and an honest promise, before anything is created. */
export async function quote(db: Database, actor: Actor, companyId: string, i: { originPointId: string; destinationPointId: string; size: 'S' | 'M' | 'L'; mode: WorkMode; cod: number; declaredValue: number; weightG: number; deadline: string; pickupAddressId?: string | undefined }, now = Date.now()) {
  requireCompany(actor, companyId);
  const [company] = await db.select().from(companies).where(eq(companies.id, companyId));
  const ends = await db.select().from(points).where(and(inArray(points.id, [i.originPointId, i.destinationPointId]), eq(points.active, true)));
  const origin = ends.find((p) => p.id === i.originPointId), destination = ends.find((p) => p.id === i.destinationPointId);
  if (!company || !origin || !destination || origin.id === destination.id) throw new AppError('invalid');
  const deadline = new Date(i.deadline);
  if (deadline.getTime() <= now) throw new AppError('invalid', { field: 'deadline' });
  const [price, promise] = await Promise.all([priceFor(db, company, i, origin, destination, now), quotePromise(db, { companyId, originPointId: origin.id, destinationPointId: destination.id, readyAt: new Date(now), deadline, size: i.size, mode: i.mode, weightG: i.weightG, declaredValue: i.declaredValue, cod: i.cod, pickupAddressId: i.pickupAddressId ?? null }, now)]);
  return { price, networkPrice: networkPrice(price), promise: promise.kind === 'none' ? { kind: promise.kind } : { kind: promise.kind, arrivesBy: new Date(promise.arrivesBy) } };
}

export async function createShipment(db: Database, actor: Actor, companyId: string, raw: CreateShipment, idempotencyKey?: string, now = Date.now()): Promise<Shipment> {
  requireCompany(actor, companyId);
  const input = createShipmentSchema.parse(raw);
  if ((prohibited as readonly string[]).includes(input.category)) throw new AppError('prohibited_item', { category: input.category });
  const [company] = await db.select().from(companies).where(eq(companies.id, companyId));
  if (!company || company.status === 'suspended') throw new AppError('forbidden');
  const phone = toE164(input.recipientPhone, company.country);
  if (!phone) throw new AppError('invalid', { field: 'recipientPhone' });
  if (idempotencyKey) {
    const [existing] = await db.select().from(shipments).where(and(eq(shipments.companyId, companyId), eq(shipments.idempotencyKey, idempotencyKey)));
    if (existing) return existing;
  }
  const readyAt = input.readyAt ? Date.parse(input.readyAt) : now, deadline = Date.parse(input.deadline);
  if (deadline <= Math.max(readyAt, now)) throw new AppError('invalid', { field: 'deadline' });
  const ends = await db.select().from(points).where(and(inArray(points.id, [input.originPointId, input.destinationPointId]), eq(points.active, true)));
  const origin = ends.find((p) => p.id === input.originPointId), destination = ends.find((p) => p.id === input.destinationPointId);
  if (!origin || !destination) throw new AppError('invalid', { field: origin ? 'destinationPointId' : 'originPointId' });
  if (input.pickupAddressId) {
    const [address] = await db.select({ id: pickupAddresses.id }).from(pickupAddresses).where(and(eq(pickupAddresses.id, input.pickupAddressId), eq(pickupAddresses.companyId, companyId), eq(pickupAddresses.areaId, origin.areaId)));
    if (!address || origin.kind === 'partner_shop') throw new AppError('invalid', { field: 'pickupAddressId' });
  }

  if (input.networkGroup) {
    const [known] = await db.select({ id: networkMembers.id }).from(networkMembers).where(and(eq(networkMembers.companyId, companyId), eq(networkMembers.status, 'approved'), eq(networkMembers.group, input.networkGroup))).limit(1);
    if (!known) throw new AppError('invalid', { field: 'networkGroup' });
  }

  const price = await priceFor(db, company, input, origin, destination, now);
  const id = crypto.randomUUID();
  return db.transaction(async (tx) => {
    const [s] = await tx.insert(shipments).values({
      id, companyId, code: randomCode(12), reference: input.reference ?? null, idempotencyKey: idempotencyKey ?? null, mode: input.mode,
      category: input.category, description: input.description, size: input.size, weightG: input.weightG, declaredValue: input.declaredValue, cod: input.cod,
      originPointId: origin.id, destinationPointId: destination.id, pickupAddressId: input.pickupAddressId ?? null, recipientFirstName: input.recipientFirstName, recipientLocale: input.recipientLocale, networkGroup: input.networkGroup ?? null,
      recipientPhoneCipher: seal(phone, `shipment-phone:${id}`), recipientPhoneHash: fingerprint(phone, 'phone'),
      handoverCodeCipher: seal(randomDigits(6), `shipment-code:${id}`), readyAt: new Date(readyAt), deadline: new Date(deadline),
      priceSnapshot: price, policySnapshot: { networkMode: company.settings.networkMode },
      testMode: actor.kind === 'api_key' && actor.testMode, isDemo: company.isDemo,
    }).onConflictDoNothing().returning();
    if (!s) {
      const [existing] = idempotencyKey ? await tx.select().from(shipments).where(and(eq(shipments.companyId, companyId), eq(shipments.idempotencyKey, idempotencyKey))) : [];
      if (existing) return existing;
      throw new AppError('conflict');
    }
    await tx.insert(shipmentEvents).values({ shipmentId: id, companyId, toState: 'draft', ...actorColumns(actor) });
    return s;
  });
}

export async function confirmShipment(db: Database, actor: Actor, id: string, now = Date.now()): Promise<Shipment> {
  await db.transaction(async (tx) => {
    const s = await lock(tx, id);
    requireCompany(actor, s.companyId);
    // The company row is the lock: two confirmations, or one and a payout, cannot count on the same money.
    const [company] = await tx.select({ status: companies.status, settings: companies.settings }).from(companies).where(eq(companies.id, s.companyId)).for('update');
    if (company?.status !== 'verified') throw new AppError('not_verified');
    if (s.state !== 'draft') return;
    // A company that chose "my network only" is never moved to strangers because its plan ran out: it decides.
    if (company.settings.networkMode === 'private' && !allows(await planOf(tx, s.companyId, now), 'network')) throw new AppError('plan_required', { feature: 'network' });
    if (!s.testMode) {
      const price = Math.max(s.priceSnapshot.companyPrice, networkPrice(s.priceSnapshot) ?? 0);
      const left = -(await balanceOf(tx, accounts.companyPayable(s.companyId))) - (await reserved(tx, s.companyId, s.id)) + s.cod - price;
      if (left < 0) throw new AppError('limit_reached', { limit: 'wallet', price, missing: -left });
    }
    await move(tx, await move(tx, s, 'confirmed', actor, {}, { confirmedAt: new Date(now) }), 'matching', { kind: 'system' });
  });
  await dispatch(db, id, now);
  return getShipment(db, actor, id);
}

export async function cancelShipment(db: Database, actor: Actor, id: string): Promise<Shipment> {
  return db.transaction(async (tx) => {
    const s = await lock(tx, id);
    if (!isStaff(actor, 'support')) requireCompany(actor, s.companyId);
    if (!canTransition(s.state, 'cancelled')) throw new AppError('wrong_state', { state: s.state });
    for (const leg of await legsOf(tx, id)) await freeLeg(tx, s, leg, 'failed');
    await tx.update(matchOffers).set({ status: 'expired' }).where(and(eq(matchOffers.shipmentId, id), eq(matchOffers.status, 'open')));
    return move(tx, s, 'cancelled', actor);
  });
}

// ---------- matching ----------

export async function trustPolicy(db: Db): Promise<readonly TrustLevel[]> {
  const rows = await db.select().from(trustLevels).orderBy(asc(trustLevels.level));
  return rows.length > 0 ? rows : defaultTrustPolicy;
}
const LIVE_LEG = ['accepted', 'carrying'] as const;

/** Everything the matcher may know about the commuters behind a set of trips. */
async function matcherTrips(db: Db, from: number, to: number, shipment: { id: string; companyId: string; mode: string; originPointId: string; destinationPointId: string; pickupAddressId?: string | null }, now: number, ownNetworkOnly = false): Promise<MatchTrip[]> {
  const [rows, nearby, policies] = await Promise.all([upcomingInstances(db, from, to), nearbyPeople(db, shipment, now), workPolicies(db)]);
  const ids = [...new Set([...rows.map((r) => r.trip.commuterId), ...nearby.map((n) => n.commuterId)])];
  if (ids.length === 0) return [];
  const [policy, people, events, carrying, cash, blocked, refused, company, members, rules, prefs] = await Promise.all([
    trustPolicy(db),
    db.select().from(commuters).where(inArray(commuters.id, ids)),
    db.select().from(trustEvents).where(inArray(trustEvents.commuterId, ids)).orderBy(asc(trustEvents.createdAt)),
    db.select({ id: shipmentLegs.commuterId, n: sql<string>`count(*)` }).from(shipmentLegs).where(and(inArray(shipmentLegs.commuterId, ids), inArray(shipmentLegs.status, [...LIVE_LEG]))).groupBy(shipmentLegs.commuterId),
    db.select({ id: codCollections.commuterId, n: sql<string>`sum(${codCollections.amount})` }).from(codCollections).where(and(inArray(codCollections.commuterId, ids), eq(codCollections.status, 'held'))).groupBy(codCollections.commuterId),
    db.select({ id: commuters.id }).from(blocks).innerJoin(commuters, eq(commuters.userId, blocks.userId)).where(and(eq(blocks.blockedKind, 'company'), eq(blocks.blockedId, shipment.companyId), inArray(commuters.id, ids))),
    db.select({ id: matchOffers.commuterId }).from(matchOffers).where(and(eq(matchOffers.shipmentId, shipment.id), eq(matchOffers.status, 'refused'))),
    db.select().from(companies).where(eq(companies.id, shipment.companyId)),
    db.select().from(networkMembers).where(and(eq(networkMembers.companyId, shipment.companyId), eq(networkMembers.status, 'approved'))),
    db.select().from(availability).where(inArray(availability.commuterId, ids)),
    db.select().from(workPreferences).where(inArray(workPreferences.commuterId, ids)),
  ]);
  const settings = company[0]?.settings;
  const approved = new Set(members.map((m) => m.commuterId));
  const allowed = (id: string): boolean => (settings?.networkMode !== 'private' && !ownNetworkOnly) || approved.has(id);
  const candidates: Candidate[] = [...rows.map(({ instance, trip }) => ({ id: instance.id, commuterId: trip.commuterId, at: instance.departsAt.getTime(), stops: instance.stops, detourLimitMin: trip.detourLimitMin, freeUnits: trip.freeUnits - instance.usedUnits, maxWeightG: trip.maxWeightG, mode: null })), ...nearby];
  return candidates.flatMap((trip) => {
    const person = people.find((p) => p.id === trip.commuterId);
    if (!person || person.status !== 'verified' || !allowed(person.id)) return [];
    if (shipment.pickupAddressId && person.publicPointsOnly) return [];
    const pref = prefs.find((p) => p.commuterId === person.id);
    if (pref?.paused) return [];
    const mine = rules.filter((r) => r.commuterId === person.id);
    const carried = Number(carrying.find((c) => c.id === trip.commuterId)?.n ?? 0);
    let working: WorkMode = trip.mode ?? 'route', most = policies[working].maxParcels;
    if (trip.mode === null && (mine.length > 0 || (pref?.daysOff.length ?? 0) > 0)) {
      const mode = activeMode({ paused: false, daysOff: pref?.daysOff ?? [], rules: mine.length > 0
        ? mine.map((r) => ({ id: r.id, mode: r.mode, days: r.days, start: r.startMin, end: r.endMin, maxParcels: r.maxParcels }))
        : [{ id: 'default', mode: 'route', days: [0, 1, 2, 3, 4, 5, 6], start: 0, end: 1440, maxParcels: 99 }] }, trip.at, TZ);
      if (!mode) return [];
      working = mode.mode; most = Math.min(mode.maxParcels, policies[working].maxParcels);
    }
    if (!policies[working].enabled || carried >= most || (shipment.mode === 'on_demand' && working === 'route')) return [];
    const trust = evaluateTrust(true, events.filter((e) => e.commuterId === person.id).map(toTrustEvent), policy);
    return [{
      id: trip.id, commuterId: person.id, stops: trip.stops, detourLimitMin: trip.detourLimitMin, freeUnits: trip.freeUnits, maxWeightG: trip.maxWeightG,
      carrying: carried, cashHeld: Number(cash.find((c) => c.id === person.id)?.n ?? 0),
      verified: true, trust: trust.level, reliability: person.reliabilityBp / 10_000,
      idleHours: person.lastAcceptedAt ? Math.max(0, (now - person.lastAcceptedAt.getTime()) / HOUR) : 72,
      blockedCompanyIds: blocked.some((b) => b.id === person.id) ? [shipment.companyId] : [],
      refusedShipmentIds: refused.some((r) => r.id === person.id) ? [shipment.id] : [],
    } satisfies MatchTrip];
  });
}
type Candidate = { id: string; commuterId: string; at: number; stops: MatchTrip['stops']; detourLimitMin: number; freeUnits: number; maxWeightG: number; mode: WorkMode | null };
const NEARBY = 'near:';
/** Minutes to cross town: 20 km an hour, plus the wait. */
const rideMinutes = (a: LatLng, b: LatLng): number => Math.round(3 + (distanceMeters(a, b) * 1.3) / 330);
/** People free now, not on a regular trip: they go to the parcel, then take it across. */
async function nearbyPeople(db: Db, s: { mode: string; originPointId: string; destinationPointId: string }, now: number): Promise<Candidate[]> {
  if (s.mode === 'route') return [];
  const [prefs, shifts, all] = await Promise.all([
    db.select().from(workPreferences).where(and(gt(workPreferences.onDemandUntil, new Date(now)), eq(workPreferences.paused, false))),
    db.select().from(availability).where(eq(availability.mode, 'full_time')), db.select().from(points)]);
  const from = all.find((p) => p.id === s.originPointId), to = all.find((p) => p.id === s.destinationPointId);
  if (!from || !to) return [];
  const here: { commuterId: string; at: LatLng; mode: WorkMode }[] = [];
  for (const p of prefs) { const at = all.find((x) => x.id === p.onDemandPointId); if (at) here.push({ commuterId: p.commuterId, at, mode: 'on_demand' }); }
  for (const r of shifts) {
    const at = all.find((x) => r.areaIds.includes(x.areaId));
    if (at && !here.some((h) => h.commuterId === r.commuterId) && activeMode({ paused: false, daysOff: [], rules: [{ id: r.id, mode: r.mode, days: r.days, start: r.startMin, end: r.endMin, maxParcels: r.maxParcels }] }, now, TZ)) here.push({ commuterId: r.commuterId, at, mode: 'full_time' });
  }
  return here.flatMap((h) => {
    const reach = rideMinutes(h.at, from);
    if (reach > 45) return [];
    const start = now + reach * MINUTE;
    return [{ id: NEARBY + h.commuterId, commuterId: h.commuterId, at: now, mode: h.mode, detourLimitMin: 15, freeUnits: 6, maxWeightG: 8000,
      stops: [{ pointId: from.id, lat: from.lat, lng: from.lng, at: start }, { pointId: to.id, lat: to.lat, lng: to.lng, at: start + rideMinutes(from, to) * MINUTE }] }];
  });
}
export type WorkPolicies = Record<WorkMode, { enabled: boolean; maxParcels: number }>;
export const defaultWorkPolicies: WorkPolicies = { route: { enabled: true, maxParcels: 6 }, on_demand: { enabled: true, maxParcels: 3 }, full_time: { enabled: true, maxParcels: 15 } };
export async function workPolicies(db: Db): Promise<WorkPolicies> {
  const [row] = await db.select().from(platformSettings).where(eq(platformSettings.key, 'work_policies'));
  return { ...defaultWorkPolicies, ...(row?.value as Partial<WorkPolicies> | undefined) };
}
const toTrustEvent = (e: typeof trustEvents.$inferSelect): TrustEvent => ({ reason: e.reason as TrustEvent['reason'], at: e.createdAt.getTime(), reversed: e.reversed });

/** Trips are planned two weeks ahead, so no later opening hours matter. */
const MAX_RELAY_DAYS = 14;
async function relayPoints(db: Db, now: number, until: number): Promise<RelayPoint[]> {
  const rows = await db.select({ p: points, capacity: partnerShops.shelfCapacity }).from(partnerShops)
    .innerJoin(points, eq(points.id, partnerShops.pointId)).where(and(eq(partnerShops.status, 'active'), eq(points.active, true)));
  const held = await db.select({ id: shipmentLegs.toPointId, n: sql<string>`count(*)` }).from(shipmentLegs)
    .innerJoin(shipments, eq(shipments.id, shipmentLegs.shipmentId)).where(eq(shipments.state, 'ready_for_handover')).groupBy(shipmentLegs.toPointId);
  const today = toWall(now, TZ).date;
  const clock = (m: number): string => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const at = (date: string, m: number): number => (m >= 1440 ? fromWall(addDays(date, 1), '00:00', TZ) : fromWall(date, clock(m), TZ));
  const days = [today]; while (days.length < MAX_RELAY_DAYS && fromWall(addDays(days.at(-1)!, 1), '00:00', TZ) < until) days.push(addDays(days.at(-1)!, 1));
  return rows.map(({ p, capacity }) => ({ pointId: p.id, lat: p.lat, lng: p.lng, open: days.map((d) => ({ from: at(d, p.opensMin), to: at(d, p.closesMin) })), freeShelf: capacity - Number(held.find((h) => h.id === p.id)?.n ?? 0) }));
}

type Draft = Pick<Shipment, 'id' | 'companyId' | 'originPointId' | 'destinationPointId' | 'readyAt' | 'deadline' | 'size' | 'weightG' | 'declaredValue' | 'cod' | 'mode'> & { pickupAddressId?: string | null };
async function toMatch(db: Db, s: Draft, now: number): Promise<MatchShipment> {
  const ends = await db.select().from(points).where(inArray(points.id, [s.originPointId, s.destinationPointId]));
  const end = (id: string) => {
    const p = ends.find((x) => x.id === id);
    if (!p) throw new AppError('invalid', { point: id });
    return { pointId: p.id, lat: p.lat, lng: p.lng };
  };
  return { id: s.id, companyId: s.companyId, origin: end(s.originPointId), destination: end(s.destinationPointId), readyAt: Math.max(now, s.readyAt.getTime()), deadline: s.deadline.getTime(),
    size: s.size, weightG: s.weightG, declaredValue: s.declaredValue, cod: s.cod };
}

/** What the product may promise for this parcel right now. */
export async function quotePromise(db: Database, s: Omit<Draft, 'id'>, now = Date.now()): Promise<ServicePromise> {
  const draft = { ...s, id: 'quote' };
  const [m, trips_, pts] = await Promise.all([toMatch(db, draft, now), matcherTrips(db, now, s.deadline.getTime(), draft, now), relayPoints(db, now, s.deadline.getTime())]);
  return servicePromise(now, TZ, trips_, pts, m);
}
/** Same-day pairs right now, with the last moment each can still be handed in. */
export async function sameDayBoard(db: Database, now = Date.now()) {
  const pts = await db.select({ p: points, areaAr: areas.nameAr, areaEn: areas.nameEn, live: areas.live }).from(points).innerJoin(areas, eq(areas.id, points.areaId)).where(eq(points.active, true)).orderBy(asc(points.kind), asc(points.id));
  // One representative point for each area; a staffed shop first.
  const byArea = [...new Map([...pts].sort((a, b) => Number(b.p.kind === 'partner_shop') - Number(a.p.kind === 'partner_shop')).reverse().map((x) => [x.p.areaId, x])).values()].filter((x) => x.live);
  const endOfDay = fromWall(addDays(toWall(now, TZ).date, 1), '00:00', TZ) - 1;
  const base = { id: 'board', companyId: 'public', mode: 'route' as const, originPointId: '', destinationPointId: '' };
  const [candidates, hubs] = await Promise.all([matcherTrips(db, now, endOfDay, base, now), relayPoints(db, now, endOfDay)]);
  const rows = [];
  for (const a of byArea) for (const b of byArea) {
    if (a === b) continue;
    const target: MatchShipment = { id: 'board', companyId: 'public', origin: { pointId: a.p.id, lat: a.p.lat, lng: a.p.lng }, destination: { pointId: b.p.id, lat: b.p.lat, lng: b.p.lng }, readyAt: now, deadline: endOfDay, size: 'M', weightG: 1000, declaredValue: 50_000, cod: 0 };
    const promise = servicePromise(now, TZ, candidates, hubs, target);
    if (promise.kind !== 'same_day') continue;
    rows.push({ fromPointId: a.p.id, toPointId: b.p.id, from: { ar: a.areaAr, en: a.areaEn }, to: { ar: b.areaAr, en: b.areaEn }, cutOff: new Date(promise.leavesBy), arrivesBy: new Date(promise.arrivesBy) });
  }
  return rows.sort((x, y) => x.cutOff.getTime() - y.cutOff.getTime());
}

/** When nothing is open today: the first of the coming days with enough planned trips, seen from its morning. */
export async function nextSameDayBoard(db: Database, now = Date.now()) {
  for (let i = 1; i <= 4; i++) { const at = fromWall(addDays(toWall(now, TZ).date, i), '07:00', TZ), items = await sameDayBoard(db, at); if (items.length) return { day: new Date(at), items }; }
  return null;
}

/** Finds carriers for a parcel in `matching` and sends offers. Returns the number of offers. */
export async function dispatch(db: Database, id: string, now = Date.now()): Promise<number> {
  return db.transaction(async (tx) => {
    const s = await lock(tx, id);
    const underWay = UNDER_WAY.includes(s.state);
    if ((s.state !== 'matching' && !underWay) || s.testMode) return 0;
    const ownOnly = s.overflowedAt === null && await waitsForOwnNetwork(tx, s, now);
    const [target, candidates, hubs] = await Promise.all([toMatch(tx, s, now), matcherTrips(tx, now, s.deadline.getTime(), s, now, ownOnly), relayPoints(tx, now, s.deadline.getTime())]);
    const promise = servicePromise(now, TZ, candidates, hubs, target);
    await tx.update(shipments).set({ promise: promise.kind, promisedAt: promise.kind === 'none' ? null : new Date(promise.arrivesBy) }).where(eq(shipments.id, id));

    const existing = await legsOf(tx, id);
    if (underWay || existing.some((l) => l.status === 'accepted')) return offerOpenLegs(tx, s, existing.filter((l) => l.status === 'open' || l.status === 'offered'), candidates, target, now);
    const { people, rules } = await networkOf(tx, s, now), stage = stageAt(s.confirmedAt?.getTime() ?? now, now), staged = s.overflowedAt === null && isStaged(rules) && (ownOnly || rules.mode !== 'private_then_open');
    if (staged) await tx.update(shipments).set({ networkStage: stage }).where(eq(shipments.id, id));
    const seen = new Set<string>(), direct = matchTrips(candidates, [target]).filter((m) => !seen.has(m.commuterId) && seen.add(m.commuterId));
    const allowed = staged ? askNow(direct, people, rules, stage) : direct;
    const [only] = existing.length === 1 && existing[0]!.toPointId === s.destinationPointId ? existing : [];
    const thinking = only ? await tx.select({ id: matchOffers.commuterId }).from(matchOffers).where(and(eq(matchOffers.legId, only.id), eq(matchOffers.status, 'open'), gt(matchOffers.expiresAt, new Date(now)))) : [];
    // Somebody is still deciding: their offer stays as it is, and only the next people are added.
    if (only && thinking.length > 0) return writeOffers(tx, s, only, 1, allowed.filter((m) => !thinking.some((x) => x.id === m.commuterId)).slice(0, OFFERS_PER_LEG), now);
    if (existing.length > 0) {
      await tx.delete(matchOffers).where(and(eq(matchOffers.shipmentId, id), ne(matchOffers.status, 'refused')));
      const refusals = await tx.select({ legId: matchOffers.legId }).from(matchOffers).where(eq(matchOffers.shipmentId, id));
      const keep = existing.find((l) => refusals.some((r) => r.legId === l.id));
      // Refusals must survive a new plan, so the first leg row that has any is reused.
      if (!keep) await tx.delete(shipmentLegs).where(eq(shipmentLegs.shipmentId, id));
    }
    const best = allowed.slice(0, OFFERS_PER_LEG);
    const relay = best.length === 0 ? planRelay(candidates, target, hubs) : null;
    const stops = best.length > 0 ? [s.destinationPointId] : relay?.plan ? relay.plan.legs.map((l) => l.toPointId) : [];
    if (stops.length === 0) return 0;
    const legs = await writeLegs(tx, s, stops);
    if (best.length > 0) return writeOffers(tx, s, legs[0]!, 1, best, now);
    let sent = 0;
    for (const [i, l] of relay!.plan!.legs.entries()) sent += await writeOffers(tx, s, legs[i]!, legs.length, [l.match], now);
    return sent;
  });
}

/** Takes back open offers. A leg nobody is asked about any more is free to be offered again. */
export async function closeOffers(tx: Db, which: SQL): Promise<number> {
  const gone = await tx.update(matchOffers).set({ status: 'expired' }).where(and(eq(matchOffers.status, 'open'), which)).returning({ legId: matchOffers.legId });
  const legs = [...new Set(gone.map((g) => g.legId))];
  if (legs.length > 0) await tx.update(shipmentLegs).set({ status: 'open' }).where(and(inArray(shipmentLegs.id, legs), eq(shipmentLegs.status, 'offered'), sql`not exists (select 1 from ${matchOffers} o where o.leg_id = ${shipmentLegs.id} and o.status = 'open')`));
  return gone.length;
}
/** The company's own people and the order it wants them asked in, as far as its plan allows. */
async function networkOf(tx: Tx, s: Shipment, now: number): Promise<{ people: Map<string, NetworkPerson>; rules: NetworkRules }> {
  const [c] = await tx.select({ settings: companies.settings }).from(companies).where(eq(companies.id, s.companyId));
  const mode = c?.settings.networkMode ?? 'open';
  if (!allows(await planOf(tx, s.companyId, now), 'network')) return { people: new Map(), rules: { mode: mode === 'private' ? 'private' : 'open', ownCouriersFirst: false, group: null } };
  const rows = await tx.select().from(networkMembers).where(and(eq(networkMembers.companyId, s.companyId), eq(networkMembers.status, 'approved')));
  return { people: new Map(rows.map((r) => [r.commuterId, r])), rules: { mode, ownCouriersFirst: c?.settings.ownCouriersFirst ?? false, group: s.networkGroup } };
}
/** In "mine first" mode, only approved people are asked until the company's own waiting time is over. */
async function waitsForOwnNetwork(tx: Tx, s: Shipment, now: number): Promise<boolean> {
  const [c] = await tx.select({ settings: companies.settings }).from(companies).where(eq(companies.id, s.companyId));
  if (c?.settings.networkMode !== 'private_then_open') return false;
  if (now - (s.confirmedAt?.getTime() ?? 0) < c.settings.overflowAfterMin * MINUTE && allows(await planOf(tx, s.companyId, now), 'network')) return true;
  await tx.update(shipments).set({ overflowedAt: new Date(now) }).where(eq(shipments.id, s.id));
  return false;
}
/** Parcels whose own-network time has run out and that still have no carrier. */
export async function overflowDue(db: Database, now: number): Promise<string[]> {
  const rows = await db.select({ id: shipments.id }).from(shipments).innerJoin(companies, eq(companies.id, shipments.companyId))
    .where(and(eq(shipments.state, 'matching'), isNull(shipments.overflowedAt), sql`${companies.settings}->>'networkMode' = 'private_then_open'`,
      sql`${shipments.confirmedAt} + make_interval(mins => (${companies.settings}->>'overflowAfterMin')::int) <= ${new Date(now).toISOString()}::timestamptz`)).limit(200);
  return rows.map((r) => r.id);
}
/** Parcels whose next stage of the company's own order has begun. */
export async function stageDue(db: Database, now: number): Promise<string[]> {
  const passed = sql`least(${LAST_STAGE}, floor(extract(epoch from (${new Date(now).toISOString()}::timestamptz - ${shipments.confirmedAt})) / ${STAGE_MIN * 60}))`;
  const rows = await db.select({ id: shipments.id }).from(shipments).innerJoin(companies, eq(companies.id, shipments.companyId))
    .where(and(eq(shipments.state, 'matching'), eq(shipments.testMode, false), isNull(shipments.overflowedAt), sql`${shipments.networkStage} < ${passed}`,
      sql`(${companies.settings}->>'networkMode' <> 'open' or (${companies.settings}->>'ownCouriersFirst')::boolean or ${shipments.networkGroup} is not null)`)).orderBy(asc(shipments.deadline)).limit(200);
  return rows.map((r) => r.id);
}
/** What each leg earns from the pool: relay point fees come out first, then distance splits the rest. */
async function shares(tx: Tx, s: Shipment, stops: string[]): Promise<{ from: string[]; pay: number[] }> {
  const all = await tx.select().from(points).where(inArray(points.id, [s.originPointId, ...stops]));
  const p = (id: string) => all.find((x) => x.id === id)!;
  const from = [s.originPointId, ...stops.slice(0, -1)];
  const pool = Math.max(0, s.priceSnapshot.commuterPayout - (stops.length - 1) * defaultPricing.pointFee);
  return { from, pay: allocate(money(pool), stops.map((to, i) => Math.max(1, Math.round(distanceMeters(p(from[i]!), p(to)))))).map((m) => m.amount) };
}
/** The company's own people earn the fixed pay it set; on a relay they get the same part of it as of the ordinary pay. */
function payFor(s: Shipment, leg: Leg, legCount: number, ownPerson: boolean): number {
  const fixed = s.priceSnapshot.networkPayout;
  if (!ownPerson || fixed === undefined) return leg.payout;
  const fees = (legCount - 1) * defaultPricing.pointFee, pool = s.priceSnapshot.commuterPayout - fees;
  return legCount === 1 ? fixed : pool > 0 ? Math.round((leg.payout * Math.max(0, fixed - fees)) / pool) : leg.payout;
}
/** The pool for carrying is fixed at creation; relay point fees come out of it, then distance splits it. */
async function writeLegs(tx: Tx, s: Shipment, stops: string[]): Promise<Leg[]> {
  const { from, pay } = await shares(tx, s, stops);
  const old = await legsOf(tx, s.id);
  const rows = stops.map((to, i) => ({ shipmentId: s.id, companyId: s.companyId, position: i, fromPointId: from[i]!, toPointId: to, payout: pay[i]!, status: 'open' as const, commuterId: null, tripInstanceId: null, plannedPickupAt: null, plannedDropoffAt: null }));
  for (const extra of old.filter((l) => l.position >= rows.length)) {
    await tx.delete(shipmentLegs).where(eq(shipmentLegs.id, extra.id));
  }
  for (const row of rows) {
    await tx.insert(shipmentLegs).values(row).onConflictDoUpdate({ target: [shipmentLegs.shipmentId, shipmentLegs.position], set: row });
  }
  return legsOf(tx, s.id);
}

async function writeOffers(tx: Tx, s: Shipment, leg: Leg, legCount: number, matches: Match[], now: number): Promise<number> {
  if (matches.length === 0) return 0;
  const own = new Set(s.priceSnapshot.networkPayout === undefined ? [] : (await tx.select({ id: networkMembers.commuterId }).from(networkMembers).where(and(eq(networkMembers.companyId, s.companyId), eq(networkMembers.status, 'approved')))).map((m) => m.id));
  const rows = await tx.insert(matchOffers).values(matches.map((m) => ({
    legId: leg.id, shipmentId: leg.shipmentId, commuterId: m.commuterId, tripInstanceId: m.tripId.startsWith(NEARBY) ? null : m.tripId, scoreBp: Math.round(m.score * 100), // Someone on call travels only for this parcel, so their whole journey counts.
    addedMinutes: m.tripId.startsWith(NEARBY) ? Math.ceil((m.dropoffAt - now) / MINUTE) : m.addedMinutes,
    payout: payFor(s, leg, legCount, own.has(m.commuterId)), reasons: m.reasons, pickupAt: new Date(m.pickupAt), dropoffAt: new Date(m.dropoffAt), expiresAt: new Date(m.tripId.startsWith(NEARBY) ? now + 10 * MINUTE : Math.min(now + 2 * HOUR, m.pickupAt - 5 * MINUTE)),
  }))).onConflictDoNothing().returning({ commuterId: matchOffers.commuterId });
  if (rows.length > 0) {
    const people = await tx.select({ userId: commuters.userId }).from(commuters).where(inArray(commuters.id, rows.map((r) => r.commuterId)));
    await tx.insert(notifications).values(people.map((p) => ({ userId: p.userId, kind: 'offer', data: { shipmentId: leg.shipmentId } })));
  }
  if (rows.length > 0) await tx.update(shipmentLegs).set({ status: 'offered' }).where(eq(shipmentLegs.id, leg.id));
  return rows.length;
}

/** One leg of a relay lost its carrier; the others stay as they are. */
async function offerOpenLegs(tx: Tx, s: Shipment, open: Leg[], candidates: MatchTrip[], target: MatchShipment, now: number): Promise<number> {
  const legs = await legsOf(tx, s.id);
  let sent = 0;
  for (const leg of open) {
    const before = legs[leg.position - 1], after = legs[leg.position + 1];
    const ends = await toMatch(tx, { ...s, originPointId: leg.fromPointId, destinationPointId: leg.toPointId }, now);
    const matches = matchTrips(candidates.filter((c) => !legs.some((l) => l.commuterId === c.commuterId)), [{ ...ends,
      readyAt: before?.plannedDropoffAt ? before.plannedDropoffAt.getTime() + 20 * MINUTE : target.readyAt,
      deadline: after?.plannedPickupAt ? after.plannedPickupAt.getTime() - 20 * MINUTE : target.deadline,
      cod: after ? 0 : s.cod }]);
    sent += await writeOffers(tx, s, leg, legs.length, matches.slice(0, OFFERS_PER_LEG), now);
  }
  return sent;
}

// ---------- offers ----------

export async function acceptOffer(db: Database, actor: Actor, offerId: string, now = Date.now()): Promise<Shipment> {
  const commuterId = requireCommuter(actor);
  const [peek] = await db.select().from(matchOffers).where(and(eq(matchOffers.id, offerId), eq(matchOffers.commuterId, commuterId)));
  if (!peek) throw new AppError('not_found');
  return db.transaction(async (tx) => {
    // Always shipment, then commuter, then trip: one lock order, so two accepts cannot deadlock.
    const s = await lock(tx, peek.shipmentId);
    const [person] = await tx.select().from(commuters).where(eq(commuters.id, commuterId)).for('update');
    const [offer] = await tx.select().from(matchOffers).where(eq(matchOffers.id, offerId));
    if (!offer || !person) throw new AppError('not_found');
    if (offer.status === 'accepted') return s;
    if (offer.status === 'taken') throw new AppError('offer_taken');
    if (offer.status !== 'open' || offer.expiresAt.getTime() <= now || (s.state !== 'matching' && !UNDER_WAY.includes(s.state))) throw new AppError('offer_closed');
    if (person.status !== 'verified') throw new AppError('not_verified');
    const legs = await legsOf(tx, s.id);
    const leg = legs.find((l) => l.id === offer.legId);
    if (!leg || leg.commuterId) throw new AppError('offer_taken');

    const events = await tx.select().from(trustEvents).where(eq(trustEvents.commuterId, commuterId)).orderBy(asc(trustEvents.createdAt));
    const trust = evaluateTrust(true, events.map(toTrustEvent), await trustPolicy(tx));
    const [busy] = await tx.select({ n: sql<string>`count(*)` }).from(shipmentLegs).where(and(eq(shipmentLegs.commuterId, commuterId), inArray(shipmentLegs.status, [...LIVE_LEG])));
    const last = leg.position === legs.length - 1;
    const refusal = checkTrustLimits({ verified: true, level: trust.level, carrying: Number(busy?.n ?? 0), cashHeld: await balanceOf(tx, accounts.commuterCash(commuterId)) }, { declaredValue: s.declaredValue, cod: last ? s.cod : 0 });
    if (refusal) throw new AppError('limit_reached', { limit: refusal });
    if (offer.tripInstanceId) {
      const [slot] = await tx.select({ i: tripInstances, free: trips.freeUnits }).from(tripInstances).innerJoin(trips, eq(trips.id, tripInstances.tripId)).where(eq(tripInstances.id, offer.tripInstanceId)).for('update', { of: tripInstances });
      if (!slot || slot.i.usedUnits + sizeUnits[s.size] > slot.free) throw new AppError('limit_reached', { limit: 'no_space' });
      await tx.update(tripInstances).set({ usedUnits: slot.i.usedUnits + sizeUnits[s.size] }).where(eq(tripInstances.id, slot.i.id));
    }
    await tx.update(matchOffers).set({ status: 'taken' }).where(and(eq(matchOffers.legId, leg.id), eq(matchOffers.status, 'open'), ne(matchOffers.id, offerId)));
    await tx.update(matchOffers).set({ status: 'accepted', answeredAt: new Date(now) }).where(eq(matchOffers.id, offerId));
    await tx.update(shipmentLegs).set({ status: 'accepted', commuterId, payout: offer.payout, tripInstanceId: offer.tripInstanceId, plannedPickupAt: offer.pickupAt, plannedDropoffAt: offer.dropoffAt }).where(eq(shipmentLegs.id, leg.id));
    await tx.update(commuters).set({ lastAcceptedAt: new Date(now) }).where(eq(commuters.id, commuterId));
    const waiting = legs.some((l) => l.id !== leg.id && l.status !== 'accepted');
    return waiting || s.state !== 'matching' ? s : move(tx, s, 'matched', actor);
  });
}

async function freeLeg(tx: Tx, s: Shipment, leg: Leg, status: 'open' | 'failed'): Promise<void> {
  if (leg.tripInstanceId && leg.status === 'accepted') {
    await tx.update(tripInstances).set({ usedUnits: sql`greatest(0, ${tripInstances.usedUnits} - ${sizeUnits[s.size]})` }).where(eq(tripInstances.id, leg.tripInstanceId));
  }
  // The next person may not be one of the company's own, so the leg goes back to the ordinary pay.
  const { pay } = await shares(tx, s, (await legsOf(tx, s.id)).map((l) => l.toPointId));
  await tx.update(shipmentLegs).set({ status, commuterId: null, tripInstanceId: null, payout: pay[leg.position] ?? leg.payout }).where(eq(shipmentLegs.id, leg.id));
}

/** Refusing is free, before or after accepting, until the parcel is in hand. */
export async function refuseOffer(db: Database, actor: Actor, offerId: string, now = Date.now()): Promise<void> {
  const commuterId = requireCommuter(actor);
  const [peek] = await db.select().from(matchOffers).where(and(eq(matchOffers.id, offerId), eq(matchOffers.commuterId, commuterId)));
  if (!peek) throw new AppError('not_found');
  const again = await db.transaction(async (tx) => {
    const s = await lock(tx, peek.shipmentId);
    const [offer] = await tx.select().from(matchOffers).where(eq(matchOffers.id, offerId));
    if (!offer || !['open', 'accepted'].includes(offer.status)) return false;
    const legs = await legsOf(tx, s.id);
    const leg = legs.find((l) => l.id === offer.legId)!;
    await tx.update(matchOffers).set({ status: 'refused', answeredAt: new Date(now) }).where(eq(matchOffers.id, offerId));
    if (offer.status === 'accepted') {
      const later = leg.position > 0 && UNDER_WAY.includes(s.state);
      if (leg.status !== 'accepted' || !(later || ['matching', 'matched', 'sealed'].includes(s.state))) throw new AppError('wrong_state', { state: s.state });
      await freeLeg(tx, s, leg, 'open');
      if (s.state !== 'matching' && !later) await move(tx, s, 'matching', actor, { reason: 'carrier_refused' });
      return true;
    }
    const [open] = await tx.select({ id: matchOffers.id }).from(matchOffers).where(and(eq(matchOffers.legId, leg.id), eq(matchOffers.status, 'open'))).limit(1);
    if (!open && !leg.commuterId) await tx.update(shipmentLegs).set({ status: 'open' }).where(eq(shipmentLegs.id, leg.id));
    return !open;
  });
  if (again) await dispatch(db, peek.shipmentId, now);
}

/**
 * Someone accepted, the parcel was ready at the agreed time, and nobody came. The parcel goes to someone else.
 * It counts only when the parcel was really there to be picked up; a late sender or a late first leg is not a no-show.
 */
export async function noShows(db: Database, now = Date.now()): Promise<number> {
  const due = await db.select({ legId: shipmentLegs.id, shipmentId: shipmentLegs.shipmentId }).from(shipmentLegs).innerJoin(shipments, eq(shipments.id, shipmentLegs.shipmentId))
    .where(and(eq(shipmentLegs.status, 'accepted'), inArray(shipments.state, ['sealed', 'ready_for_handover']), lte(shipmentLegs.plannedPickupAt, new Date(now - limits.noShowMinutes() * MINUTE)))).limit(200);
  let n = 0;
  for (const d of due) {
    const freed = await db.transaction(async (tx) => {
      const s = await lock(tx, d.shipmentId), legs = await legsOf(tx, s.id), leg = legs.find((l) => l.id === d.legId);
      if (!leg?.commuterId || leg.status !== 'accepted' || !leg.plannedPickupAt) return false;
      const later = leg.position > 0;
      if (s.state !== (later ? 'ready_for_handover' : 'sealed') || legs.some((l) => l.position < leg.position && l.status !== 'done')) return false;
      const [ready] = later ? await tx.select({ at: custodyRecords.occurredAt }).from(custodyRecords).where(eq(custodyRecords.shipmentId, s.id)).orderBy(desc(custodyRecords.position)).limit(1)
        : await tx.select({ at: seals.appliedAt }).from(seals).where(and(eq(seals.shipmentId, s.id), eq(seals.status, 'applied')));
      if (!ready?.at || ready.at.getTime() > leg.plannedPickupAt.getTime()) return false;
      await addTrust(tx, leg.commuterId, 'no_show_after_accept', s.id);
      // Marked as refused, so the same parcel is not offered to them again.
      await tx.update(matchOffers).set({ status: 'refused', answeredAt: new Date(now) }).where(and(eq(matchOffers.legId, leg.id), eq(matchOffers.commuterId, leg.commuterId), eq(matchOffers.status, 'accepted')));
      await freeLeg(tx, s, leg, 'open');
      if (!later) await move(tx, s, 'matching', { kind: 'system' }, { reason: 'no_show' });
      return true;
    });
    if (freed) { n++; await dispatch(db, d.shipmentId, now); }
  }
  return n;
}

// ---------- seal and custody ----------

export async function sealShipment(db: Database, actor: Actor, id: string, raw: unknown, now = Date.now()): Promise<Shipment> {
  const input = sealSchema.parse(raw);
  return db.transaction(async (tx) => {
    const s = await lock(tx, id);
    requireCompany(actor, s.companyId);
    const [current] = await tx.select().from(seals).where(and(eq(seals.shipmentId, id), eq(seals.status, 'applied')));
    if (current?.number === input.sealNumber && s.state === 'sealed') return s;
    if (s.state !== 'matched') throw new AppError('wrong_state', { state: s.state });
    // Matched again after a refusal: the parcel is still under the same seal.
    if (current?.number === input.sealNumber) {
      // It is ready for the new carrier from this moment, not from the first time.
      await tx.update(seals).set({ appliedAt: new Date(now) }).where(eq(seals.id, current.id));
      return move(tx, s, 'sealed', actor, { sealNumber: input.sealNumber });
    }
    if (current) await tx.update(seals).set({ status: 'void' }).where(eq(seals.id, current.id));
    const [used] = await tx.update(seals).set({ shipmentId: id, photoKey: input.photoKey, status: 'applied', appliedAt: new Date(now) })
      .where(and(eq(seals.number, input.sealNumber), eq(seals.companyId, s.companyId), eq(seals.status, 'issued'))).returning();
    if (!used) throw new AppError('seal_mismatch', { reason: 'not_issued_to_company' });
    return move(tx, s, 'sealed', actor, { sealNumber: input.sealNumber });
  });
}

type Step = { to: Party; leg: Leg | null; pointId: string | null };

/** Works out who should receive next, and checks that this actor may record it. */
function nextStep(s: Shipment, legs: Leg[], holding: Party, to: Handover['to'], actor: Actor): Step {
  const operates = (pointId: string): boolean => actor.kind === 'user' && actor.pointIds.includes(pointId);
  const isCommuter = (id: string | null): boolean => id !== null && actor.kind === 'user' && actor.commuterId === id;
  if (to === 'commuter') {
    const leg = legs.find((l) => l.status === 'accepted');
    if (!leg || !isCommuter(leg.commuterId)) throw new AppError('not_found');
    if (s.state !== 'sealed' && !(leg.position > 0 && s.state === 'ready_for_handover')) throw new AppError('wrong_state', { state: s.state });
    return { to: { kind: 'commuter', id: leg.commuterId! }, leg, pointId: leg.fromPointId };
  }
  const carrying = legs.find((l) => l.status === 'carrying') ?? null;
  if (to === 'point') {
    if (!carrying || !operates(carrying.toPointId)) throw new AppError('not_found');
    if (s.state !== 'in_transit') throw new AppError('wrong_state', { state: s.state });
    return { to: { kind: 'point', id: carrying.toPointId }, leg: carrying, pointId: carrying.toPointId };
  }
  const mine = holding.kind === 'commuter' ? isCommuter(holding.id) : holding.kind === 'point' && operates(holding.id);
  if (to === 'recipient') {
    if (!mine) throw new AppError('not_found');
    if (!['in_transit', 'ready_for_handover'].includes(s.state) || legs.some((l) => !['carrying', 'done'].includes(l.status))) throw new AppError('wrong_state', { state: s.state });
    return { to: { kind: 'recipient', id: s.id }, leg: carrying, pointId: s.destinationPointId };
  }
  requireCompany(actor, s.companyId);
  if (s.state !== 'returning') throw new AppError('wrong_state', { state: s.state });
  return { to: { kind: 'company', id: s.companyId }, leg: null, pointId: s.originPointId };
}

const expectedCode = (s: Shipment, to: Handover['to'], position: number): string =>
  to === 'recipient' ? unseal(s.handoverCodeCipher, `shipment-code:${s.id}`) : stepCode(s.id, position);

export async function recordHandover(db: Database, actor: Actor, id: string, raw: Handover, now = Date.now()): Promise<Shipment> {
  const input = handoverSchema.parse(raw);
  // Counted outside the transaction, so a wrong guess is counted even though its work rolls back.
  await hit(db, `handover:${id}`, 12, 10 * MINUTE, now);
  const result = await db.transaction(async (tx): Promise<{ s: Shipment } | { alarm: 'seal_mismatch' | 'seal_broken'; s: Shipment }> => {
    const s = await lock(tx, id);
    const [legs, chain] = [await legsOf(tx, id), await chainOf(tx, id)];
    const sender: Party = { kind: 'company', id: s.companyId };
    const holding = holder(sender, chain);
    const replay = chain.find((r) => r.clientKey === input.clientKey);
    if (replay) {
      const involved = [replay.from, replay.to].some((p) => actor.kind === 'user' && ((p.kind === 'commuter' && p.id === actor.commuterId) || (p.kind === 'point' && actor.pointIds.includes(p.id))))
        || belongsTo(actor, s.companyId);
      if (!involved) throw new AppError('not_found');
      return { s };
    }
    const step = nextStep(s, legs, holding, input.to, actor);
    const [applied] = await tx.select().from(seals).where(and(eq(seals.shipmentId, id), eq(seals.status, 'applied')));
    if (!applied) throw new AppError('wrong_state', { reason: 'not_sealed' });
    // A phone's clock can be wrong; it may be in the past while offline, but never in the future.
    const at = Math.min(Date.parse(input.occurredAt), now);
    const position = chain.length;
    const checked = handOver(sender, applied.number, chain, { from: holding, to: step.to, sealNumber: input.sealNumber, sealIntact: input.sealIntact,
      codeMatches: safeEqual(input.code, expectedCode(s, input.to, position)), at, pointId: step.pointId, clientKey: input.clientKey });
    if (!checked.ok) {
      // One wrong digit is not a swapped seal: the person reads it again first, and says so if it really differs.
      if (checked.error === 'seal_mismatch' && !input.sealDiffers) throw new AppError('seal_mismatch', { retry: true });
      if (checked.error === 'seal_mismatch' || checked.error === 'seal_broken') {
        await openIncident(tx, s, actor, checked.error === 'seal_broken' ? 'seal_broken' : 'risk_flag', checked.error === 'seal_broken' ? 'الختم مكسور عند التسليم / Seal broken at the handover' : 'رقم الختم مختلف عند التسليم / A different seal number at the handover', [{ code: checked.error, expected: applied.number, seen: input.sealNumber }]);
        return { alarm: checked.error, s };
      }
      throw new AppError(checked.error);
    }
    const collects = input.to === 'recipient' && s.cod > 0;
    if (collects && input.cashReceived !== s.cod) throw new AppError('cash_mismatch', { expected: s.cod });
    await tx.insert(custodyRecords).values({ shipmentId: id, companyId: s.companyId, legId: step.leg?.id ?? null, position, fromKind: holding.kind, fromId: holding.id, toKind: step.to.kind, toId: step.to.id,
      sealNumber: applied.number, clientKey: input.clientKey, pointId: step.pointId, lat: input.lat ?? null, lng: input.lng ?? null, photoKey: input.photoKey ?? null, occurredAt: new Date(at) });

    const data = { position, pointId: step.pointId };
    if (input.to === 'commuter') {
      await tx.update(shipmentLegs).set({ status: 'carrying' }).where(eq(shipmentLegs.id, step.leg!.id));
      const first = s.state === 'sealed' ? await move(tx, s, 'picked_up', actor, data) : s;
      return { s: await move(tx, first, 'in_transit', actor, data) };
    }
    if (step.leg) await tx.update(shipmentLegs).set({ status: 'done' }).where(eq(shipmentLegs.id, step.leg.id));
    if (input.to === 'point') await tellCarrier(tx, id, 'accepted', 'arrived');
    if (input.to === 'point') return { s: await move(tx, s, 'ready_for_handover', actor, data) };
    if (input.to === 'company') {
      await tx.update(seals).set({ status: 'opened' }).where(eq(seals.id, applied.id));
      const back = await move(tx, s, 'returned', actor, data);
      await postSettlement(tx, back);
      return { s: back };
    }
    const ready = s.state === 'in_transit' ? await move(tx, s, 'ready_for_handover', actor, data) : s;
    const done = await move(tx, ready, 'delivered', actor, data, { deliveredAt: new Date(at) });
    await tx.update(seals).set({ status: 'opened' }).where(eq(seals.id, applied.id));
    if (collects) {
      const account = holding.kind === 'point' ? accounts.pointCash(holding.id) : accounts.commuterCash(holding.id);
      await tx.insert(codCollections).values({ shipmentId: id, companyId: s.companyId, commuterId: holding.kind === 'commuter' ? holding.id : null, pointId: holding.kind === 'point' ? holding.id : null, amount: s.cod, currency: s.currency, collectedAt: new Date(at) });
      await post(tx, cashCollected(s, account)!, id);
    }
    const carriers = [...new Set(legs.flatMap((l) => (l.commuterId ? [l.commuterId] : [])))];
    if (carriers.length > 0) await tx.insert(trustEvents).values(carriers.map((commuterId) => ({ commuterId, shipmentId: id, reason: at <= s.deadline.getTime() ? 'delivered_on_time' : 'delivered_late' })));
    if (s.cod === 0) return { s: await settle(tx, done, now) };
    return { s: done };
  });
  if ('alarm' in result) throw new AppError(result.alarm, { incident: true });
  return result.s;
}

/** The code this viewer must show, if the next step needs one from them. */
export async function codeToShow(db: Database, actor: Actor, id: string): Promise<{ code: string; for: Handover['to'] } | null> {
  const [s] = await db.select().from(shipments).where(eq(shipments.id, id));
  if (!s) throw new AppError('not_found');
  const [legs, chain] = await Promise.all([legsOf(db, id), chainOf(db, id)]);
  const holding = holder({ kind: 'company', id: s.companyId }, chain);
  const holds = belongsTo(actor, s.companyId) ? holding.kind === 'company'
    : actor.kind === 'user' && ((holding.kind === 'commuter' && holding.id === actor.commuterId) || (holding.kind === 'point' && actor.pointIds.includes(holding.id)));
  if (!holds) return null;
  if (s.state === 'returning') return { code: stepCode(id, chain.length), for: 'company' };
  // The giver shows the code and the receiver types it in.
  const waiting = legs.some((l) => l.status === 'accepted');
  if ((s.state === 'sealed' || s.state === 'ready_for_handover') && waiting && holding.kind !== 'commuter') return { code: stepCode(id, chain.length), for: 'commuter' };
  if (s.state === 'in_transit' && holding.kind === 'commuter') return { code: stepCode(id, chain.length), for: 'point' };
  return null;
}

// ---------- failed handover and return ----------

async function requireHolder(tx: Tx, s: Shipment, actor: Actor): Promise<void> {
  const h = holder({ kind: 'company', id: s.companyId }, await chainOf(tx, s.id));
  const ok = actor.kind === 'user' && ((h.kind === 'commuter' && h.id === actor.commuterId) || (h.kind === 'point' && actor.pointIds.includes(h.id)));
  if (!ok) throw new AppError('not_holder');
}

export async function failHandover(db: Database, actor: Actor, id: string, reason: 'no_answer' | 'refused' | 'wrong_place' | 'cash_not_ready', clientKey?: string): Promise<Shipment> {
  return db.transaction(async (tx) => {
    const s = await lock(tx, id);
    if (clientKey && actor.kind === 'user') {
      const [before] = await tx.select({ id: shipmentEvents.id }).from(shipmentEvents).where(and(eq(shipmentEvents.shipmentId, id), eq(shipmentEvents.toState, 'handover_failed'), eq(shipmentEvents.actorId, actor.userId), sql`${shipmentEvents.data}->>'clientKey' = ${clientKey}`)).limit(1);
      if (before) return s;
    }
    await requireHolder(tx, s, actor);
    if (!['in_transit', 'ready_for_handover'].includes(s.state)) throw new AppError('wrong_state', { state: s.state });
    if ((await legsOf(tx, id)).some((l) => !['carrying', 'done'].includes(l.status))) throw new AppError('wrong_state', { reason: 'legs_remaining' });
    const ready = s.state === 'in_transit' ? await move(tx, s, 'ready_for_handover', actor) : s;
    return move(tx, ready, 'handover_failed', actor, { reason, ...(clientKey ? { clientKey } : {}) });
  });
}

export async function rescheduleHandover(db: Database, actor: Actor, id: string, deadline: Date, now = Date.now()): Promise<Shipment> {
  if (deadline.getTime() <= now) throw new AppError('invalid', { field: 'deadline' });
  return db.transaction(async (tx) => {
    const s = await lock(tx, id);
    if (!isStaff(actor, 'support')) requireCompany(actor, s.companyId);
    if (s.state !== 'handover_failed') throw new AppError('wrong_state', { state: s.state });
    const again = await move(tx, s, 'rescheduled', actor, { deadline: deadline.toISOString() }, { deadline });
    return move(tx, again, 'ready_for_handover', { kind: 'system' });
  });
}

export async function startReturn(db: Database, actor: Actor, id: string): Promise<Shipment> {
  return db.transaction(async (tx) => {
    const s = await lock(tx, id);
    if (!isStaff(actor, 'support')) requireCompany(actor, s.companyId);
    if (!canTransition(s.state, 'returning') || s.state === 'incident') throw new AppError('wrong_state', { state: s.state });
    return move(tx, s, 'returning', actor);
  });
}

// ---------- incidents ----------

async function openIncident(tx: Tx, s: Shipment, actor: Actor, kind: (typeof incidents.$inferInsert)['kind'], details: string, signals: unknown[] = [], clientKey: string | null = null): Promise<string> {
  const [row] = await tx.insert(incidents).values({ shipmentId: s.id, companyId: s.companyId, reportedBy: actor.kind === 'user' ? actor.userId : null, kind, severity: kind === 'other' ? 'medium' : 'high', details, signals, clientKey }).returning({ id: incidents.id });
  if (canTransition(s.state, 'incident')) await move(tx, s, 'incident', actor, { incidentId: row!.id, kind }, { stateBeforeIncident: s.state });
  return row!.id;
}

/** Anyone in the parcel's journey can report it. Reporting never costs a commuter anything. */
export async function reportIncident(db: Database, actor: Actor, id: string, kind: (typeof incidents.$inferInsert)['kind'], details: string, clientKey?: string): Promise<string> {
  return db.transaction(async (tx) => {
    const s = await lock(tx, id);
    const legs = await legsOf(tx, id);
    const offered = actor.kind === 'user' && actor.commuterId
      ? (await tx.select({ id: matchOffers.id }).from(matchOffers).where(and(eq(matchOffers.shipmentId, id), eq(matchOffers.commuterId, actor.commuterId))).limit(1)).length > 0 : false;
    const atPoint = actor.kind === 'user' && legs.some((l) => actor.pointIds.includes(l.toPointId));
    if (!offered && !atPoint && !isStaff(actor, 'support')) requireCompany(actor, s.companyId);
    // The parcel is locked, so a phone that sends the same report twice always finds the first one.
    const [before] = clientKey ? await tx.select({ id: incidents.id }).from(incidents).where(and(eq(incidents.shipmentId, id), eq(incidents.clientKey, clientKey))) : [];
    return before?.id ?? openIncident(tx, s, actor, kind, details, [], clientKey);
  });
}

/** What a person at support decided about the people involved. Nothing is assumed: both are off unless chosen. */
export type Judgement = { /** The report of an unsafe parcel was right. */ reportConfirmed?: boolean | undefined; /** Whoever carried it was responsible. */ atFault?: boolean | undefined };
/** A seal with another number is reported as a flag, and is the same fault as a broken one. */
const faultOf = (i: typeof incidents.$inferSelect): 'seal_broken_at_fault' | 'parcel_lost_at_fault' | null =>
  i.kind === 'lost' ? 'parcel_lost_at_fault' : i.kind === 'seal_broken' || i.signals.some((x) => (x as { code?: string }).code === 'seal_mismatch') ? 'seal_broken_at_fault' : null;
export async function resolveIncident(db: Database, actor: Actor, incidentId: string, resolution: string, outcome: 'continue' | 'return', now = Date.now(), judged: Judgement = {}): Promise<Shipment | null> {
  requireStaff(actor, 'support');
  return db.transaction(async (tx) => {
    const [i] = await tx.select().from(incidents).where(eq(incidents.id, incidentId)).for('update');
    if (!i) throw new AppError('not_found');
    if (i.status === 'resolved') throw new AppError('conflict');
    await tx.update(incidents).set({ status: 'resolved', resolution, resolvedAt: new Date(now) }).where(eq(incidents.id, incidentId));
    if (!i.shipmentId) return null;
    const s = await lock(tx, i.shipmentId), chain = await chainOf(tx, s.id);
    if (judged.reportConfirmed) {
      const [by] = i.kind === 'unsafe_contents' && i.reportedBy ? await tx.select({ id: commuters.id }).from(commuters).where(eq(commuters.userId, i.reportedBy)) : [];
      if (!by) throw new AppError('invalid', { field: 'reportConfirmed' });
      await addTrust(tx, by.id, 'reported_unsafe_parcel', s.id);
    }
    if (judged.atFault) {
      const reason = faultOf(i), carrier = chain.findLast((r) => r.to.kind === 'commuter')?.to.id;
      if (!reason || !carrier) throw new AppError('invalid', { field: 'atFault' });
      await addTrust(tx, carrier, reason, s.id);
    }
    const [other] = await tx.select({ id: incidents.id }).from(incidents).where(and(eq(incidents.shipmentId, s.id), ne(incidents.status, 'resolved'))).limit(1);
    if (other || s.state !== 'incident') return s;
    // It never left the sender, so there is nothing to carry back and nothing to pay for.
    if (chain.length === 0) {
      for (const l of await legsOf(tx, s.id)) await freeLeg(tx, s, l, 'failed');
      await tx.update(seals).set({ status: 'opened' }).where(and(eq(seals.shipmentId, s.id), eq(seals.status, 'applied')));
      return move(tx, s, 'returned', actor, { incidentId });
    }
    if (outcome === 'return') return move(tx, s, 'returning', actor, { incidentId });
    const back = s.stateBeforeIncident;
    const to: ShipmentState = back === 'delivered' ? 'delivered' : back === 'ready_for_handover' || back === 'handover_failed' ? 'ready_for_handover' : back === 'in_transit' || back === 'picked_up' || back === 'rescheduled' ? 'in_transit' : 'returning';
    const moved = await move(tx, s, to, actor, { incidentId }, { stateBeforeIncident: null });
    return moved.state === 'delivered' ? settle(tx, moved, now) : moved;
  });
}

// ---------- money ----------

async function postSettlement(tx: Tx, s: Shipment): Promise<void> {
  const legs = await legsOf(tx, s.id);
  const p = s.priceSnapshot;
  const ends = await tx.select({ id: points.id, kind: points.kind }).from(points).where(inArray(points.id, [s.originPointId, s.destinationPointId]));
  const shops = ends.filter((e) => e.kind === 'partner_shop').map((e) => e.id);
  const fees = new Map<string, number>();
  if (shops.length > 0) allocate(money(p.pointFee), shops.map(() => 1)).forEach((m, i) => fees.set(shops[i]!, m.amount));
  // Only what really happened is paid: a leg nobody travelled costs the company nothing.
  const travelled = legs.filter((l) => l.commuterId && ['carrying', 'done'].includes(l.status));
  for (const l of travelled.filter((x) => x.status === 'done' && x.position < legs.length - 1)) fees.set(l.toPointId, (fees.get(l.toPointId) ?? 0) + defaultPricing.pointFee);
  const payouts = new Map<string, number>();
  for (const l of travelled) payouts.set(l.commuterId!, (payouts.get(l.commuterId!) ?? 0) + l.payout);
  const total = (m: Map<string, number>): number => [...m.values()].reduce((a, b) => a + b, 0), companyPrice = p.platformFee + total(fees) + total(payouts);
  await tx.update(shipments).set({ charged: companyPrice }).where(eq(shipments.id, s.id));
  await post(tx, settleShipment({ id: s.id, companyId: s.companyId, currency: s.currency, cod: s.cod, companyPrice, platformFee: p.platformFee,
    payouts: [...payouts].map(([commuterId, amount]) => ({ commuterId, amount })), pointFees: [...fees].map(([pointId, amount]) => ({ pointId, amount })) }), s.id);
}

/** Settles a delivered parcel, unless its cash is still out or an incident is open. */
async function settle(tx: Tx, s: Shipment, now: number): Promise<Shipment> {
  if (s.state !== 'delivered') return s;
  const [open] = await tx.select({ id: incidents.id }).from(incidents).where(and(eq(incidents.shipmentId, s.id), ne(incidents.status, 'resolved'))).limit(1);
  if (open) return s;
  if (s.cod > 0) {
    const [cash] = await tx.select().from(codCollections).where(eq(codCollections.shipmentId, s.id));
    if (!cash || cash.status === 'held') return s;
  }
  await postSettlement(tx, s);
  return move(tx, s, 'settled', { kind: 'system' }, {}, { settledAt: new Date(now) });
}

/** Finance, or a payment provider, confirms that a holder's cash has arrived. */
export async function depositCash(db: Database, actor: Actor, shipmentIds: string[], now = Date.now()): Promise<Shipment[]> {
  requireStaff(actor, 'finance');
  const out: Shipment[] = [];
  for (const id of [...new Set(shipmentIds)].sort()) {
    out.push(await db.transaction(async (tx) => {
      const s = await lock(tx, id);
      const [cash] = await tx.select().from(codCollections).where(eq(codCollections.shipmentId, id)).for('update');
      if (!cash) throw new AppError('not_found');
      if (cash.status === 'held') {
        await tx.update(codCollections).set({ status: 'deposited', depositedAt: new Date(now) }).where(eq(codCollections.id, cash.id));
        await post(tx, cashDeposited(id, cash.commuterId ? accounts.commuterCash(cash.commuterId) : accounts.pointCash(cash.pointId!), cash.amount, cash.currency), id);
        if (cash.commuterId && !cashIsLate(cash.collectedAt, now)) await addTrust(tx, cash.commuterId, 'cash_settled_on_time', id);
      }
      return settle(tx, s, now);
    }));
  }
  return out;
}

// ---------- reads ----------

/** What the company pays is for the company and our own team, not for the people who carry. */
export const seesPrice = (actor: Actor, s: Shipment): boolean => belongsTo(actor, s.companyId) || isStaff(actor, 'support', 'finance');
export async function getShipment(db: Database, actor: Actor, id: string): Promise<Shipment> {
  const [s] = await db.select().from(shipments).where(eq(shipments.id, id));
  if (!s) throw new AppError('not_found');
  if (seesPrice(actor, s)) return s;
  if (actor.kind === 'user') {
    const legs = await legsOf(db, id);
    if (legs.some((l) => (l.commuterId !== null && l.commuterId === actor.commuterId) || actor.pointIds.includes(l.toPointId))) return s;
  }
  throw new AppError('not_found');
}

/** Public tracking: status, window and point. No phone, full name, address or commuter position. */
export async function track(db: Database, code: string): Promise<{ code: string; state: ShipmentState; windowEnd: Date; point: { ar: string; en: string }; history: { state: ShipmentState; at: Date }[]; companyId: string }> {
  const [row] = await db.select({ s: shipments, p: points }).from(shipments).innerJoin(points, eq(points.id, shipments.destinationPointId)).where(eq(shipments.code, code.trim().toUpperCase()));
  if (!row || row.s.state === 'draft') throw new AppError('not_found');
  const events = await db.select({ state: shipmentEvents.toState, at: shipmentEvents.at }).from(shipmentEvents).where(eq(shipmentEvents.shipmentId, row.s.id)).orderBy(asc(shipmentEvents.at));
  return { code: row.s.code, state: row.s.state, windowEnd: row.s.promisedAt ?? row.s.deadline, point: { ar: row.p.nameAr, en: row.p.nameEn }, history: events.filter((e) => e.state !== 'draft'), companyId: row.s.companyId };
}

/** Offers that still matter to this commuter: what they need to know before accepting. */
export async function myOffers(db: Database, actor: Actor, now = Date.now()) {
  const commuterId = requireCommuter(actor);
  const from = alias(points, 'from_point'), to = alias(points, 'to_point');
  return db.select({ id: matchOffers.id, shipmentId: shipments.id, companyId: shipments.companyId, company: companies.name, fromPointId: from.id, toPointId: to.id, from: { ar: from.nameAr, en: from.nameEn }, to: { ar: to.nameAr, en: to.nameEn }, category: shipments.category, description: shipments.description, size: shipments.size, weightG: shipments.weightG, declaredValue: shipments.declaredValue,
    cod: shipments.cod, currency: shipments.currency, payout: matchOffers.payout, addedMinutes: matchOffers.addedMinutes, reasons: matchOffers.reasons, pickupAt: matchOffers.pickupAt, dropoffAt: matchOffers.dropoffAt, expiresAt: matchOffers.expiresAt,
    // Said before accepting: the first carrier collects from the company's address, not from the point.
    atAddress: sql<boolean>`${shipments.pickupAddressId} is not null and ${shipmentLegs.position} = 0` })
    .from(matchOffers).innerJoin(shipments, eq(shipments.id, matchOffers.shipmentId)).innerJoin(companies, eq(companies.id, shipments.companyId)).innerJoin(shipmentLegs, eq(shipmentLegs.id, matchOffers.legId))
    .innerJoin(from, eq(from.id, shipmentLegs.fromPointId)).innerJoin(to, eq(to.id, shipmentLegs.toPointId))
    .where(and(eq(matchOffers.commuterId, commuterId), eq(matchOffers.status, 'open'), gt(matchOffers.expiresAt, new Date(now)))).orderBy(desc(matchOffers.scoreBp));
}

/** For the admin inspector: exactly what the matcher would see for this parcel now. */
export async function matcherInputs(db: Database, id: string, now = Date.now()): Promise<{ target: MatchShipment; candidates: MatchTrip[] }> {
  const [s] = await db.select().from(shipments).where(eq(shipments.id, id));
  if (!s) throw new AppError('not_found');
  return { target: await toMatch(db, s, now), candidates: await matcherTrips(db, now, s.deadline.getTime(), s, now) };
}

/** Everything that has happened to one parcel, for the people in its journey. First names only. */
export async function journey(db: Database, actor: Actor, id: string) {
  const s = await getShipment(db, actor, id);
  const owner = belongsTo(actor, s.companyId) || isStaff(actor, 'support', 'finance');
  const [events, records, legs, live, places, problems] = await Promise.all([
    db.select({ state: shipmentEvents.toState, at: shipmentEvents.at, by: shipmentEvents.actorKind, reason: sql<string | null>`${shipmentEvents.data}->>'reason'` }).from(shipmentEvents).where(eq(shipmentEvents.shipmentId, id)).orderBy(asc(shipmentEvents.at)),
    db.select().from(custodyRecords).where(eq(custodyRecords.shipmentId, id)).orderBy(asc(custodyRecords.position)),
    legsOf(db, id), db.select().from(seals).where(eq(seals.shipmentId, id)), db.select({ id: points.id, ar: points.nameAr, en: points.nameEn }).from(points),
    owner ? db.select({ id: incidents.id, kind: incidents.kind, status: incidents.status, createdAt: incidents.createdAt }).from(incidents).where(eq(incidents.shipmentId, id)) : []]);
  const carriers = legs.flatMap((l) => (l.commuterId ? [l.commuterId] : []));
  const names = carriers.length > 0 ? await db.select({ id: commuters.id, name: commuters.firstName, photo: sql<boolean>`${commuters.photoKey} is not null` }).from(commuters).where(inArray(commuters.id, carriers)) : [];
  const nameOf = (p: Party): string | null => (p.kind === 'commuter' ? names.find((n) => n.id === p.id)?.name ?? null : p.kind === 'recipient' ? s.recipientFirstName : null);
  const place = (pid: string | null) => { const p = places.find((x) => x.id === pid); return p ? { ar: p.ar, en: p.en } : null; };
  const chain: CustodyRecord[] = records.map((r) => ({ from: { kind: r.fromKind, id: r.fromId }, to: { kind: r.toKind, id: r.toId }, sealNumber: r.sealNumber, at: r.occurredAt.getTime(), pointId: r.pointId, clientKey: r.clientKey }));
  const now = holder({ kind: 'company', id: s.companyId }, chain);
  const seal_ = live.find((x) => x.status === 'applied') ?? live.find((x) => x.status === 'opened');
  return {
    holder: { kind: now.kind, name: nameOf(now) }, seal: seal_ ? { number: seal_.number, status: seal_.status, photo: seal_.photoKey !== null } : null,
    from: place(s.originPointId), to: place(s.destinationPointId), events,
    custody: chain.map((r) => ({ from: { kind: r.from.kind, name: nameOf(r.from) }, to: { kind: r.to.kind, name: nameOf(r.to) }, at: new Date(r.at), place: place(r.pointId), sealNumber: r.sealNumber })),
    legs: legs.map((l) => ({ position: l.position, from: place(l.fromPointId), to: place(l.toPointId), status: l.status, name: names.find((n) => n.id === l.commuterId)?.name ?? null, photo: belongsTo(actor, s.companyId) && (l.status === 'accepted' || l.status === 'carrying') && (names.find((n) => n.id === l.commuterId)?.photo ?? false), plannedPickupAt: l.plannedPickupAt, plannedDropoffAt: l.plannedDropoffAt })),
    incidents: problems, ...(owner ? { price: s.priceSnapshot, overflowedAt: s.overflowedAt } : {}),
  };
}

// ---------- the recipient, who has only the tracking code ----------
async function byCode(db: Database, code: string): Promise<Shipment> {
  const [s] = await db.select().from(shipments).where(eq(shipments.code, code.trim().toUpperCase()));
  if (!s || s.state === 'draft') throw new AppError('not_found');
  return s;
}
/** The handover code opens only to someone who knows the end of the phone number the parcel was sent to. */
export async function recipientCode(db: Database, code: string, last4: string, now = Date.now()) {
  const s = await byCode(db, code);
  if (s.personalDataRemovedAt) throw new AppError('not_found');
  await hit(db, `recipient-code:${s.id}`, 5, 60 * MINUTE, now);
  if (!safeEqual(unseal(s.recipientPhoneCipher, `shipment-phone:${s.id}`).slice(-4), last4)) throw new AppError('wrong_code');
  return { code: unseal(s.handoverCodeCipher, `shipment-code:${s.id}`), cod: s.cod, currency: s.currency };
}
export async function recipientReport(db: Database, code: string, details: string, now = Date.now()): Promise<void> {
  const s = await byCode(db, code);
  await hit(db, `recipient-report:${s.id}`, 3, 24 * 60 * MINUTE, now);
  await db.insert(incidents).values({ shipmentId: s.id, companyId: s.companyId, kind: 'other', severity: 'medium', details });
}
/** After a missed handover the recipient picks a new time themselves. */
export async function recipientReschedule(db: Database, code: string, deadline: Date, now = Date.now()): Promise<void> {
  const s = await byCode(db, code);
  if (deadline.getTime() > now + 4 * 24 * 60 * MINUTE) throw new AppError('invalid', { field: 'deadline' });
  await hit(db, `recipient-reschedule:${s.id}`, 3, 24 * 60 * MINUTE, now);
  await rescheduleHandover(db, { kind: 'system' }, s.id, deadline, now);
}
/** While nobody carries it yet, the recipient may choose another point in the same area. */
export async function recipientPoints(db: Database, code: string) {
  const s = await byCode(db, code);
  const [here] = await db.select().from(points).where(eq(points.id, s.destinationPointId));
  const all = await db.select({ id: points.id, ar: points.nameAr, en: points.nameEn, kind: points.kind, opensMin: points.opensMin, closesMin: points.closesMin }).from(points).where(and(eq(points.areaId, here!.areaId), eq(points.active, true), ne(points.id, s.originPointId)));
  return { current: s.destinationPointId, canChange: s.state === 'matching', items: all };
}
export async function recipientMove(db: Database, code: string, pointId: string, now = Date.now()): Promise<void> {
  const { id } = await byCode(db, code);
  const { items } = await recipientPoints(db, code);
  if (!items.some((p) => p.id === pointId)) throw new AppError('invalid', { field: 'pointId' });
  await db.transaction(async (tx) => {
    const s = await lock(tx, id);
    if (s.state !== 'matching' || (await legsOf(tx, id)).some((l) => l.commuterId)) throw new AppError('wrong_state', { state: s.state });
    await tx.delete(shipmentLegs).where(eq(shipmentLegs.shipmentId, id));
    await tx.update(shipments).set({ destinationPointId: pointId }).where(eq(shipments.id, id));
  });
  await dispatch(db, id, now);
}
/** Who is due a message with the tracking link: the shop has confirmed their order, so they can still choose another point. */
export async function messageRecipients(db: Database, send: (m: { to: string; name: string; code: string; companyId: string; locale: 'ar' | 'en' }) => Promise<void>, now = Date.now()): Promise<number> {
  const due = await db.select().from(shipments).where(and(notInArray(shipments.state, ['draft', 'cancelled', 'delivered', 'settled', 'returning', 'returned']), isNull(shipments.personalDataRemovedAt), isNull(shipments.recipientNotifiedAt), eq(shipments.testMode, false), eq(shipments.isDemo, false))).limit(100);
  let sent = 0;
  for (const s of due) {
    // Claimed first, so two runs never send twice.
    const [mine] = await db.update(shipments).set({ recipientNotifiedAt: new Date(now) }).where(and(eq(shipments.id, s.id), isNull(shipments.recipientNotifiedAt))).returning({ id: shipments.id });
    if (!mine) continue;
    try { await send({ to: unseal(s.recipientPhoneCipher, `shipment-phone:${s.id}`), name: s.recipientFirstName, code: s.code, companyId: s.companyId, locale: s.recipientLocale }); sent++; }
    catch (e) { console.error('[recipient message]', e instanceof Error ? e.message : e); await db.update(shipments).set({ recipientNotifiedAt: null }).where(eq(shipments.id, s.id)); }
  }
  return sent;
}

/** What a scanned label or seal means to the person holding the scanner. */
export async function scan(db: Database, actor: Actor, value: string) {
  const v = value.trim().toUpperCase();
  const [bySeal] = await db.select({ id: seals.shipmentId }).from(seals).where(eq(sql`upper(${seals.number})`, v));
  const [byLabel] = bySeal?.id ? [] : await db.select({ id: shipments.id }).from(shipments).where(eq(shipments.code, v));
  const id = bySeal?.id ?? byLabel?.id;
  if (!id) throw new AppError('not_found');
  const s = await getShipment(db, actor, id);
  const [chain, legs] = [await chainOf(db, id), await legsOf(db, id)];
  const h = holder({ kind: 'company', id: s.companyId }, chain);
  const points_ = actor.kind === 'user' ? actor.pointIds : [], me = actor.kind === 'user' ? actor.commuterId : null;
  const last = legs.every((l) => ['carrying', 'done'].includes(l.status));
  const next = s.state === 'in_transit' && legs.some((l) => l.status === 'carrying' && points_.includes(l.toPointId)) ? 'receive'
    : (h.kind === 'point' && points_.includes(h.id) && s.state === 'ready_for_handover') ? (last ? 'give_recipient' : 'show_code')
    : me && legs.some((l) => l.status === 'accepted' && l.commuterId === me) && ['sealed', 'ready_for_handover'].includes(s.state) ? 'pick_up'
    : h.kind === 'commuter' && h.id === me ? 'give_recipient' : 'view';
  return { id, state: s.state, next, cod: s.cod };
}
