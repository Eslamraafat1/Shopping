import { walkMinutes, type LatLng } from './geo';
import { sizeUnits, type Size } from './parcel';
import { MINUTE } from './time';
import { checkTrustLimits, type TrustLevel } from './trust';

export type TripStop = LatLng & { pointId: string; at: number };
export type MatchTrip = {
  id: string;
  commuterId: string;
  stops: readonly TripStop[];
  detourLimitMin: number;
  freeUnits: number;
  maxWeightG: number;
  carrying: number;
  cashHeld: number;
  verified: boolean;
  trust: TrustLevel;
  /** 0 to 1: share of accepted parcels handed over on time. New commuters start at 0.8. */
  reliability: number;
  /** Hours since the last accepted job, used for fair rotation. */
  idleHours: number;
  blockedCompanyIds?: readonly string[];
  refusedShipmentIds?: readonly string[];
};
export type MatchShipment = {
  id: string;
  companyId: string;
  origin: LatLng & { pointId: string };
  destination: LatLng & { pointId: string };
  readyAt: number;
  deadline: number;
  size: Size;
  weightG: number;
  declaredValue: number;
  cod: number;
  prohibited?: boolean;
};
export type Reason =
  | { code: 'pickup_on_route' | 'dropoff_on_route' }
  | { code: 'pickup_walk' | 'dropoff_walk' | 'arrives_early'; minutes: number };
export type Match = {
  tripId: string; commuterId: string; shipmentId: string;
  score: number; addedMinutes: number; pickupAt: number; dropoffAt: number; reasons: Reason[];
};
export type Mismatch =
  | 'prohibited' | 'blocked' | 'refused_before' | 'no_space' | 'too_heavy'
  | 'not_verified' | 'parcel_value' | 'parcel_count' | 'cash_limit'
  | 'wrong_way' | 'detour' | 'not_ready' | 'too_late';

/** Handing over or receiving takes two minutes at a point. */
const HANDLING_MIN = 2;

export function matchOne(trip: MatchTrip, s: MatchShipment): { match: Match } | { mismatch: Mismatch } {
  if (s.prohibited) return { mismatch: 'prohibited' };
  if (trip.blockedCompanyIds?.includes(s.companyId)) return { mismatch: 'blocked' };
  if (trip.refusedShipmentIds?.includes(s.id)) return { mismatch: 'refused_before' };
  if (sizeUnits[s.size] > trip.freeUnits) return { mismatch: 'no_space' };
  if (s.weightG > trip.maxWeightG) return { mismatch: 'too_heavy' };
  const limit = checkTrustLimits({ ...trip, level: trip.trust }, s);
  if (limit) return { mismatch: limit };

  let best: Match | null = null;
  // The most specific failure met while searching, so the inspector can explain a refusal.
  const failures = new Set<Mismatch>();
  const inWalk = trip.stops.map((p) => walkMinutes(p, s.origin));
  const outWalk = trip.stops.map((p) => walkMinutes(p, s.destination));

  for (let i = 0; i < trip.stops.length - 1; i++) {
    for (let j = i + 1; j < trip.stops.length; j++) {
      const from = trip.stops[i]!, to = trip.stops[j]!;
      const pickupWalk = inWalk[i]!, dropWalk = outWalk[j]!;
      const pickupDetour = pickupWalk * 2 + HANDLING_MIN;
      const added = pickupDetour + dropWalk * 2 + HANDLING_MIN;
      if (added > trip.detourLimitMin) { failures.add('detour'); continue; }
      const pickupAt = from.at + pickupWalk * MINUTE;
      if (pickupAt < s.readyAt) { failures.add('not_ready'); continue; }
      const dropoffAt = to.at + (pickupDetour + dropWalk) * MINUTE;
      if (dropoffAt > s.deadline) { failures.add('too_late'); continue; }
      const slackMin = (s.deadline - dropoffAt) / MINUTE;
      const score =
        40 * (1 - added / Math.max(trip.detourLimitMin, 1)) +
        20 * Math.min(1, slackMin / 120) +
        20 * trip.reliability +
        10 * Math.min(1, trip.trust.level / 5) +
        10 * Math.min(1, trip.idleHours / 72);
      if (best && best.score >= score) continue;
      const walk = (minutes: number, on: 'pickup_on_route' | 'dropoff_on_route', off: 'pickup_walk' | 'dropoff_walk'): Reason =>
        minutes < 1 ? { code: on } : { code: off, minutes: Math.ceil(minutes) };
      const reasons = [walk(pickupWalk, 'pickup_on_route', 'pickup_walk'), walk(dropWalk, 'dropoff_on_route', 'dropoff_walk')];
      if (slackMin >= 30) reasons.push({ code: 'arrives_early', minutes: Math.floor(slackMin) });
      best = {
        tripId: trip.id, commuterId: trip.commuterId, shipmentId: s.id,
        score: Math.round(score * 100) / 100, addedMinutes: Math.ceil(added),
        pickupAt: Math.round(pickupAt), dropoffAt: Math.round(dropoffAt), reasons,
      };
    }
  }
  if (best) return { match: best };
  if (failures.has('too_late')) return { mismatch: 'too_late' };
  if (failures.has('not_ready')) return { mismatch: 'not_ready' };
  const nearIn = inWalk.findIndex((m) => m * 2 + 2 * HANDLING_MIN <= trip.detourLimitMin);
  const nearOut = outWalk.findLastIndex((m) => m * 2 + 2 * HANDLING_MIN <= trip.detourLimitMin);
  return { mismatch: nearIn >= 0 && nearOut >= 0 && nearOut <= nearIn ? 'wrong_way' : 'detour' };
}

/** All fitting pairs, best first. Ties break on ids so results are repeatable. */
export function matchTrips(trips: readonly MatchTrip[], shipments: readonly MatchShipment[]): Match[] {
  const out: Match[] = [];
  for (const t of trips) for (const s of shipments) {
    const r = matchOne(t, s);
    if ('match' in r) out.push(r.match);
  }
  return out.sort((a, b) => b.score - a.score || a.tripId.localeCompare(b.tripId) || a.shipmentId.localeCompare(b.shipmentId));
}

const ar = new Intl.NumberFormat('ar-EG');
const units = [{ minutes: 1, ar: ['دقيقة', 'دقيقتين', 'دقايق'], en: 'minute' }, { minutes: 60, ar: ['ساعة', 'ساعتين', 'ساعات'], en: 'hour' }, { minutes: 1440, ar: ['يوم', 'يومين', 'أيام'], en: 'day' }] as const;
/** From two hours on, time is said in hours, and from two days on in days: nobody plans in thousands of minutes. */
function span(minutes: number, locale: 'ar' | 'en'): string {
  const u = units[minutes >= 2880 ? 2 : minutes >= 120 ? 1 : 0], n = Math.floor(minutes / u.minutes), [one, two, few] = u.ar;
  if (locale === 'en') return `${n} ${u.en}${n === 1 ? '' : 's'}`;
  return n === 1 ? one : n === 2 ? two : `${ar.format(n)} ${n >= 3 && n <= 10 ? few : one}`;
}
export function describeReason(r: Reason, locale: 'ar' | 'en'): string {
  switch (r.code) {
    case 'pickup_on_route': return locale === 'ar' ? 'الاستلام من محطة على سكتك' : 'Pickup is at a stop on your route';
    case 'dropoff_on_route': return locale === 'ar' ? 'التسليم في محطة على سكتك' : 'Drop-off is at a stop on your route';
    case 'pickup_walk': return locale === 'ar' ? `الاستلام على بعد ${span(r.minutes, locale)} من محطتك` : `Pickup is ${span(r.minutes, locale)} from your stop`;
    case 'dropoff_walk': return locale === 'ar' ? `التسليم على بعد ${span(r.minutes, locale)} من محطتك` : `Drop-off is ${span(r.minutes, locale)} from your stop`;
    case 'arrives_early': return locale === 'ar' ? `هتوصل قبل الميعاد بـ ${span(r.minutes, locale)}` : `Arrives ${span(r.minutes, locale)} before the deadline`;
  }
}
