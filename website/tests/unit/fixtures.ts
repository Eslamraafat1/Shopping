import type { MatchShipment, MatchTrip } from '@/engines/matching';
import { defaultTrustPolicy } from '@/engines/trust';
import { fromWall, MINUTE } from '@/engines/time';
export const tz = 'Africa/Cairo';
export const at = (time: string, date = '2026-12-27') => fromWall(date, time, tz);
/** Test points on one straight street, about 2.2 km apart. */
export const P = (n: number, off = 0) => ({ pointId: `p${n}${off ? 'x' : ''}`, lat: 30 + n * 0.02, lng: 31 + off });
export const trip = (id: string, from: number, to: number, start: string, extra: Partial<MatchTrip> = {}): MatchTrip => {
  const step = from <= to ? 1 : -1, stops = [];
  for (let n = from, k = 0; n !== to + step; n += step, k++) stops.push({ ...P(n), at: at(start) + k * 5 * MINUTE });
  return { id, commuterId: `c-${id}`, stops, detourLimitMin: 15, freeUnits: 6, maxWeightG: 5000, carrying: 0, cashHeld: 0,
    verified: true, trust: defaultTrustPolicy[2]!, reliability: 0.9, idleHours: 10, ...extra };
};
export const shipment = (from: number, to: number, extra: Partial<MatchShipment> = {}): MatchShipment => ({
  id: 's1', companyId: 'co1', origin: P(from), destination: P(to), readyAt: at('07:00'), deadline: at('20:00'),
  size: 'M', weightG: 900, declaredValue: 60_000, cod: 60_000, ...extra });
