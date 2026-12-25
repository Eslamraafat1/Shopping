import { matchOne, type Match, type MatchShipment, type MatchTrip } from './matching';
import { walkMinutes, type LatLng } from './geo';
import { MINUTE } from './time';

export type RelayPoint = LatLng & { pointId: string; opensAt: number; closesAt: number; freeShelf: number };
export type RelayPlan = { legs: { match: Match; toPointId: string }[]; arrivesAt: number; confidence: number };
export type RelayResult = { plan: RelayPlan } | { plan: null; why: 'no_route' | 'low_confidence'; best?: RelayPlan };

const BUFFER = 20 * MINUTE;
const MIN_CONFIDENCE = 0.55;
const MAX_LEGS = 3;

/** Combines up to three legs through staffed points, with a buffer at each one. */
export function planRelay(trips: readonly MatchTrip[], s: MatchShipment, points: readonly RelayPoint[]): RelayResult {
  let best: RelayPlan | null = null;
  // Most trips never come near most points. Working that out once per point keeps the search small.
  const near = new Map<string, Set<string>>();
  const passes = (p: LatLng & { pointId: string }): Set<string> => {
    let set = near.get(p.pointId);
    if (!set) near.set(p.pointId, set = new Set(trips.filter((t) => t.stops.some((x) => walkMinutes(x, p) * 2 <= t.detourLimitMin)).map((t) => t.id)));
    return set;
  };
  const search = (origin: MatchShipment['origin'], readyAt: number, legs: RelayPlan['legs'], confidence: number, visited: string[]): void => {
    // Another leg can only lower the confidence.
    if (best && confidence < best.confidence) return;
    const here = passes(origin), free = trips.filter((t) => here.has(t.id) && !legs.some((l) => l.match.commuterId === t.commuterId));
    const leg = (destination: MatchShipment['destination'], deadline: number) => {
      const there = passes(destination);
      return free.flatMap((t) => {
        if (!there.has(t.id)) return [];
        const r = matchOne(t, { ...s, origin, destination, readyAt, deadline, cod: destination.pointId === s.destination.pointId ? s.cod : 0 });
        return 'match' in r ? [{ match: r.match, reliability: t.reliability }] : [];
      });
    };
    for (const f of leg(s.destination, s.deadline)) {
      const slack = Math.min(1, (s.deadline - f.match.dropoffAt) / (30 * MINUTE));
      const c = confidence * f.reliability * (0.8 + 0.2 * slack);
      if (!best || c > best.confidence + 1e-9 || (Math.abs(c - best.confidence) < 1e-9 && f.match.dropoffAt < best.arrivesAt)) {
        best = { legs: [...legs, { match: f.match, toPointId: s.destination.pointId }], arrivesAt: f.match.dropoffAt, confidence: c };
      }
    }
    if (legs.length >= MAX_LEGS - 1) return;
    for (const p of points) {
      if (visited.includes(p.pointId) || p.freeShelf < 1 || p.pointId === s.destination.pointId) continue;
      const arrivals = leg(p, Math.min(p.closesAt, s.deadline) - BUFFER)
        .filter((f) => f.match.dropoffAt >= p.opensAt)
        .sort((a, b) => b.reliability - a.reliability || a.match.dropoffAt - b.match.dropoffAt)
        .slice(0, 4);
      for (const f of arrivals) {
        search(p, f.match.dropoffAt + BUFFER, [...legs, { match: f.match, toPointId: p.pointId }], confidence * f.reliability, [...visited, p.pointId]);
      }
    }
  };
  search(s.origin, s.readyAt, [], 1, [s.origin.pointId]);
  const found = best as RelayPlan | null;
  if (!found) return { plan: null, why: 'no_route' };
  return found.confidence >= MIN_CONFIDENCE ? { plan: found } : { plan: null, why: 'low_confidence', best: found };
}
