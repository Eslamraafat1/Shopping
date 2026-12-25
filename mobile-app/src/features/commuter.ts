import type { UseQueryResult } from '@tanstack/react-query';
import type { Carry, CommuterHome, Trip } from '@/api/types';
import { useApi } from '@/lib/query';
import { withSteps, type LocalCarry } from '@/offline/overlay';
import { useSteps } from '@/offline/runtime';

export const useCommuter = (every?: number): UseQueryResult<CommuterHome> => useApi<CommuterHome>('/me/commuter', every);
export function useCarrying(h: CommuterHome | undefined): LocalCarry[] { const steps = useSteps(); return (h?.carrying ?? []).map((c) => withSteps(c, steps)); }
/** What the parcel is waiting for, from the point of view of the person carrying it. */
export type Need = 'wait_early' | 'wait_seal' | 'pick_up' | 'give_shop' | 'give_buyer' | 'give_back' | 'wait_company' | 'wait_time' | 'held' | 'done';
export function needOf(c: LocalCarry): Need {
  if (c.finished) return 'done';
  if (c.state === 'incident') return 'held';
  if (c.status !== 'carrying') return c.early ? 'wait_early' : c.state === (c.relay ? 'ready_for_handover' : 'sealed') ? 'pick_up' : 'wait_seal';
  if (c.state === 'returning') return 'give_back';
  if (c.state === 'handover_failed') return 'wait_company';
  if (c.state === 'rescheduled') return 'wait_time';
  return c.last ? 'give_buyer' : 'give_shop';
}
export const handoverHref = (c: Carry, need: Need): string => {
  const p = new URLSearchParams({ to: need === 'pick_up' ? 'commuter' : need === 'give_buyer' ? 'recipient' : need === 'give_shop' ? 'point' : 'company', side: need === 'pick_up' || need === 'give_buyer' ? 'type' : 'show', title: c.description });
  if (need === 'give_buyer' && c.cod) p.set('cash', String(c.cod));
  if (need === 'pick_up' && c.relay) p.set('from', 'shop');
  return `/handover/${c.shipmentId}?${p.toString()}`;
};
/** The next time a trip leaves, in Cairo. */
export function nextRide(trips: readonly Trip[], now = Date.now()): { trip: Trip; at: number } | null {
  const best: { trip: Trip; at: number }[] = [], parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now), get = (k: string): number => Number(parts.find((p) => p.type === k)!.value);
  const wall = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute')), midnight = Date.UTC(get('year'), get('month') - 1, get('day'));
  for (const trip of trips) if (trip.status === 'active') for (const s of trip.schedule) {
    const [h = 0, m = 0] = s.departsAt.split(':').map(Number);
    let at = midnight + ((s.weekday - new Date(midnight).getUTCDay() + 7) % 7) * 86_400_000 + (h * 60 + m) * 60_000;
    if (at <= wall) at += 7 * 86_400_000;
    best.push({ trip, at: now + at - wall });
  }
  return best.sort((a, b) => a.at - b.at)[0] ?? null;
}
