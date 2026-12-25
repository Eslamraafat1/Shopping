import type { CommuterHome, Rule } from '@/api/types';

type Prefs = NonNullable<CommuterHome['preferences']>;
/** The API saves work settings as a whole, so a change to one of them carries the others along. */
export function workBody(h: CommuterHome, change: Partial<Pick<Prefs, 'daysOff' | 'paused' | 'quietStartMin' | 'quietEndMin' | 'dailyNotificationLimit'>> & { rules?: Rule[] }): Record<string, unknown> {
  const p = h.preferences;
  return { rules: h.rules.map(({ mode, days, startMin, endMin, maxParcels }) => ({ mode, days, startMin, endMin, maxParcels })), daysOff: p?.daysOff ?? [], paused: p?.paused ?? false, quietStartMin: p?.quietStartMin ?? 1320, quietEndMin: p?.quietEndMin ?? 480, dailyNotificationLimit: p?.dailyNotificationLimit ?? 6, ...change };
}
