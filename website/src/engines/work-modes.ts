import { workModes, type WorkMode } from './parcel';
import { toWall } from './time';

/** `days` uses 0 for Sunday. A window with end before start runs past midnight. */
export type WorkRule = { id: string; mode: WorkMode; days: readonly number[]; start: number; end: number; maxParcels: number };
export type WorkSettings = { rules: readonly WorkRule[]; daysOff: readonly string[]; paused: boolean };
export type ActiveMode = { mode: WorkMode; maxParcels: number; ruleId: string };

const covers = (r: WorkRule, weekday: number, minute: number): boolean => {
  if (r.start === r.end) return false;
  if (r.start < r.end) return r.days.includes(weekday) && minute >= r.start && minute < r.end;
  return (r.days.includes(weekday) && minute >= r.start) || (r.days.includes((weekday + 6) % 7) && minute < r.end);
};
const length = (r: WorkRule): number => (r.end - r.start + 1440) % 1440;
const priority = (m: WorkMode): number => workModes.indexOf(m);

/**
 * One mode applies at a time. When rules overlap the shorter window wins, because it is
 * the more deliberate choice; then full time over on demand over route; then the id.
 */
export function activeMode(settings: WorkSettings, instant: number, timeZone: string): ActiveMode | null {
  if (settings.paused) return null;
  const w = toWall(instant, timeZone);
  if (settings.daysOff.includes(w.date)) return null;
  const [rule] = settings.rules
    .filter((r) => covers(r, w.weekday, w.minuteOfDay))
    .sort((a, b) => length(a) - length(b) || priority(b.mode) - priority(a.mode) || a.id.localeCompare(b.id));
  return rule ? { mode: rule.mode, maxParcels: rule.maxParcels, ruleId: rule.id } : null;
}
