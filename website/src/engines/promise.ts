import { matchOne, type MatchShipment, type MatchTrip } from './matching';
import { planRelay, type RelayPoint } from './relay';
import { toWall } from './time';

/** `leavesBy`: after this moment the promise no longer stands. */
export type ServicePromise =
  | { kind: 'same_day'; arrivesBy: number; leavesBy: number; carriers: number }
  | { kind: 'later'; arrivesBy: number; leavesBy: number; carriers: number }
  | { kind: 'none'; reason: 'no_capacity' | 'low_confidence' };

/** Two independent carriers are needed before anything is promised. */
const MIN_CARRIERS = 2;

/** The only function in the product allowed to say "same day". */
export function servicePromise(
  now: number, timeZone: string, trips: readonly MatchTrip[], points: readonly RelayPoint[], s: MatchShipment,
): ServicePromise {
  const today = toWall(now, timeZone).date;
  const direct = new Map<string, number>(), leaving = new Map<string, number>();
  for (const t of trips) {
    const r = matchOne(t, s);
    if (!('match' in r)) continue;
    direct.set(t.commuterId, Math.min(r.match.dropoffAt, direct.get(t.commuterId) ?? Infinity));
    leaving.set(t.commuterId, Math.max(r.match.pickupAt, leaving.get(t.commuterId) ?? 0));
  }
  // Promise the second-best arrival, so losing one carrier does not break it.
  const secure = [...direct.values()].sort((a, b) => a - b)[MIN_CARRIERS - 1];
  if (secure !== undefined) {
    return { kind: toWall(secure, timeZone).date === today ? 'same_day' : 'later', arrivesBy: secure, leavesBy: [...leaving.values()].sort((a, b) => b - a)[MIN_CARRIERS - 1]!, carriers: direct.size };
  }
  // A lone direct carrier is not enough, and must not come back disguised as a one-leg relay.
  const relay = planRelay(trips.filter((t) => !direct.has(t.commuterId)), s, points);
  if (relay.plan && relay.plan.confidence >= 0.7) {
    return { kind: toWall(relay.plan.arrivesAt, timeZone).date === today ? 'same_day' : 'later', arrivesBy: relay.plan.arrivesAt, leavesBy: relay.plan.legs[0]!.match.pickupAt, carriers: relay.plan.legs.length };
  }
  return { kind: 'none', reason: direct.size > 0 || relay.plan || relay.why === 'low_confidence' ? 'low_confidence' : 'no_capacity' };
}
