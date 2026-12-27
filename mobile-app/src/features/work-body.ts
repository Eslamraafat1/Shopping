import type { CommuterHome, Rule } from '@/api/types';

type Prefs = NonNullable<CommuterHome['preferences']>;
/** The API saves work settings as a whole, so a change to one of them carries the others along. Quiet hours have their own address. */
export function workBody(h: CommuterHome, change: Partial<Pick<Prefs, 'daysOff' | 'paused'>> & { rules?: Rule[] }): Record<string, unknown> {
  const p = h.preferences;
  return { rules: h.rules.map(({ mode, days, startMin, endMin, maxParcels }) => ({ mode, days, startMin, endMin, maxParcels })), daysOff: p?.daysOff ?? [], paused: p?.paused ?? false, ...change };
}
