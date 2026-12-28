import { describe, expect, it } from 'vitest';
import { describeReason, matchOne, matchTrips, type MatchTrip } from '@/engines/matching';
import { planRelay, type RelayPoint } from '@/engines/relay';
import { servicePromise } from '@/engines/promise';
import { defaultTrustPolicy } from '@/engines/trust';
import { at, P, shipment, trip, tz } from './fixtures';
const why = (t = trip('t', 0, 6, '08:00'), s = shipment(1, 4)) => { const r = matchOne(t, s); return 'match' in r ? 'match' : r.mismatch; };
describe('matching', () => {
  it('matches a parcel along the trip and explains it', () => {
    const r = matchOne(trip('t', 0, 6, '08:00'), shipment(1, 4));
    if (!('match' in r)) throw new Error(r.mismatch);
    expect(r.match.addedMinutes).toBe(4);
    expect(r.match.pickupAt).toBe(at('08:05'));
    expect(r.match.reasons.map((x) => x.code)).toEqual(['pickup_on_route', 'dropoff_on_route', 'arrives_early']);
  });
  it('gives the right reason for each refusal', () => {
    expect(why(trip('t', 6, 0, '08:00'))).toBe('wrong_way');
    expect(why(trip('t', 0, 3, '08:00'))).toBe('detour');
    expect(why(trip('t', 0, 6, '06:00'))).toBe('not_ready');
    expect(why(undefined, shipment(1, 4, { deadline: at('08:10') }))).toBe('too_late');
    expect(why(trip('t', 0, 6, '08:00', { freeUnits: 2 }))).toBe('no_space');
    expect(why(undefined, shipment(1, 4, { weightG: 6000 }))).toBe('too_heavy');
    expect(why(undefined, shipment(1, 4, { prohibited: true }))).toBe('prohibited');
    expect(why(trip('t', 0, 6, '08:00', { blockedCompanyIds: ['co1'] }))).toBe('blocked');
    expect(why(trip('t', 0, 6, '08:00', { refusedShipmentIds: ['s1'] }))).toBe('refused_before');
    expect(why(trip('t', 0, 6, '08:00', { verified: false }))).toBe('not_verified');
    expect(why(trip('t', 0, 6, '08:00', { trust: defaultTrustPolicy[0]! }))).toBe('parcel_value');
    expect(why(trip('t', 0, 6, '08:00', { cashHeld: 290_000 }))).toBe('cash_limit');
  });
  it('respects the detour limit', () => {
    const near = shipment(1, 4, { destination: P(4, 0.003) });
    expect(why(undefined, near)).toBe('match');
    expect(why(trip('t', 0, 6, '08:00', { detourLimitMin: 5 }), near)).toBe('detour');
  });
  it('rotates fairly between equal commuters, repeatably', () => {
    const trips = [trip('a', 0, 6, '08:00', { idleHours: 1 }), trip('b', 0, 6, '08:00', { idleHours: 70 })];
    expect(matchTrips(trips, [shipment(1, 4)]).map((m) => m.tripId)).toEqual(['b', 'a']);
    expect(matchTrips([...trips].reverse(), [shipment(1, 4)]).map((m) => m.tripId)).toEqual(['b', 'a']);
  });
  it('writes Arabic counts naturally', () => {
    expect(describeReason({ code: 'pickup_walk', minutes: 4 }, 'ar')).toContain('٤ دقايق');
    expect(describeReason({ code: 'pickup_walk', minutes: 2 }, 'ar')).toContain('دقيقتين');
    expect(describeReason({ code: 'pickup_walk', minutes: 12 }, 'ar')).toContain('١٢ دقيقة');
    const early = (minutes: number, l: 'ar' | 'en') => describeReason({ code: 'arrives_early', minutes }, l);
    expect(early(119, 'en')).toBe('Arrives 119 minutes before the deadline');
    expect(early(2001, 'en')).toBe('Arrives 33 hours before the deadline');
    expect(early(2001, 'ar')).toContain('٣٣ ساعة');
    expect(early(125, 'ar')).toContain('ساعتين');
    expect(early(4400, 'ar')).toContain('٣ أيام');
    expect(early(2880, 'en')).toContain('2 days');
  });
});
const hub = (n: number, extra: Partial<RelayPoint> = {}): RelayPoint => ({ ...P(n), open: [{ from: at('08:00'), to: at('22:00') }], freeShelf: 5, ...extra });
describe('relay', () => {
  it('joins two legs with a buffer', () => {
    const r = planRelay([trip('a', 0, 4, '08:00'), trip('b', 4, 8, '10:00')], shipment(0, 8), [hub(4)]);
    expect(r.plan?.legs.map((l) => l.toPointId)).toEqual(['p4', 'p8']);
    expect(r.plan!.legs[1]!.match.pickupAt - r.plan!.legs[0]!.match.dropoffAt).toBeGreaterThanOrEqual(20 * 60_000);
  });
  it('refuses a missed connection, a full shelf and a closed point', () => {
    const a = trip('a', 0, 4, '08:00');
    expect(planRelay([a, trip('b', 4, 8, '08:25')], shipment(0, 8), [hub(4)]).plan).toBeNull();
    expect(planRelay([a, trip('b', 4, 8, '10:00')], shipment(0, 8), [hub(4, { freeShelf: 0 })]).plan).toBeNull();
    expect(planRelay([a, trip('b', 4, 8, '10:00')], shipment(0, 8), [hub(4, { open: [{ from: at('09:00'), to: at('22:00') }] })]).plan).toBeNull();
  });
  it('uses the shop on any day before the deadline, and keeps a parcel on the shelf overnight', () => {
    const day = 24 * 60 * 60_000, late = { ...shipment(0, 8), deadline: at('22:00') + 2 * day }, week = [0, 1, 2].map((d) => ({ from: at('08:00') + d * day, to: at('22:00') + d * day }));
    const next = (t: MatchTrip): MatchTrip => ({ ...t, stops: t.stops.map((x) => ({ ...x, at: x.at + day })) });
    expect(planRelay([next(trip('a', 0, 4, '08:00')), next(trip('b', 4, 8, '10:00'))], late, [hub(4, { open: week })]).plan?.legs).toHaveLength(2);
    expect(planRelay([trip('a', 0, 4, '08:00'), next(trip('b', 4, 8, '10:00'))], late, [hub(4, { open: week })]).plan?.legs).toHaveLength(2);
    // Nobody can collect before the shop opens.
    expect(planRelay([trip('a', 0, 4, '08:00'), next(trip('b', 4, 8, '06:00'))], late, [hub(4, { open: week })]).plan).toBeNull();
  });
  it('says so when confidence is low', () => {
    const r = planRelay([trip('a', 0, 4, '08:00', { reliability: 0.6 }), trip('b', 4, 8, '10:00', { reliability: 0.6 })], shipment(0, 8), [hub(4)]);
    expect(r).toMatchObject({ plan: null, why: 'low_confidence' });
  });
  it('uses three legs at most', () => {
    const chain = [trip('a', 0, 2, '08:00'), trip('b', 2, 4, '09:00'), trip('c', 4, 6, '10:00'), trip('d', 6, 8, '11:00')];
    const pts = [hub(2), hub(4), hub(6)];
    expect(planRelay(chain, shipment(0, 6), pts).plan?.legs).toHaveLength(3);
    expect(planRelay(chain, shipment(0, 8), pts).plan).toBeNull();
  });
});
describe('service promise', () => {
  const now = at('07:00');
  it('needs two carriers and promises the second arrival', () => {
    const a = trip('a', 0, 6, '08:00'), b = trip('b', 0, 6, '12:00');
    expect(servicePromise(now, tz, [a], [], shipment(1, 4)).kind).toBe('none');
    const r = servicePromise(now, tz, [a, b], [], shipment(1, 4));
    expect(r.kind).toBe('same_day');
    if (r.kind !== 'none') expect(r.arrivesBy).toBeGreaterThan(at('12:00'));
  });
  it('says later, not same day, when capacity is tomorrow', () => {
    const s = shipment(1, 4, { deadline: at('20:00', '2026-12-28') });
    const shift = (id: string) => { const t = trip(id, 0, 6, '08:00'); return { ...t, stops: t.stops.map((x) => ({ ...x, at: x.at + 86_400_000 })) }; };
    expect(servicePromise(now, tz, [shift('a'), shift('b')], [], s).kind).toBe('later');
  });
});
