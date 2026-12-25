/** Trust comes only from verification and history. Gender, photo and area are not inputs. */
export type TrustLevel = {
  level: number;
  minScore: number;
  maxParcelValue: number; // minor units
  maxParcels: number;
  maxCashHeld: number; // minor units
};

export const defaultTrustPolicy: readonly TrustLevel[] = [
  { level: 1, minScore: 0, maxParcelValue: 50_000, maxParcels: 1, maxCashHeld: 0 },
  { level: 2, minScore: 20, maxParcelValue: 100_000, maxParcels: 2, maxCashHeld: 100_000 },
  { level: 3, minScore: 60, maxParcelValue: 250_000, maxParcels: 4, maxCashHeld: 300_000 },
  { level: 4, minScore: 150, maxParcelValue: 500_000, maxParcels: 8, maxCashHeld: 800_000 },
  { level: 5, minScore: 400, maxParcelValue: 1_000_000, maxParcels: 15, maxCashHeld: 1_500_000 },
];

export const trustReasons = {
  delivered_on_time: 2,
  delivered_late: 0,
  cash_settled_on_time: 1,
  reported_unsafe_parcel: 1,
  refused_before_pickup: 0, // refusing is always free
  no_show_after_accept: -6,
  cash_overdue: -10,
  seal_broken_at_fault: -25,
  parcel_lost_at_fault: -60,
  appeal_accepted: 0, // carries its own delta, reversing the event it answers
} as const;
export type TrustReason = keyof typeof trustReasons;
export type TrustEvent = { reason: TrustReason; at: number; reversed?: boolean };

export type TrustState = {
  score: number;
  level: TrustLevel;
  next: { level: TrustLevel; pointsNeeded: number } | null;
  /** True when a person must look at the account. The engine never bans on its own. */
  needsReview: boolean;
};

export function evaluateTrust(
  verified: boolean,
  events: readonly TrustEvent[],
  policy: readonly TrustLevel[] = defaultTrustPolicy,
): TrustState {
  const live = events.filter((e) => !e.reversed);
  const score = Math.max(0, live.reduce((total, e) => Math.max(0, total + trustReasons[e.reason]), 0));
  const ladder = [...policy].sort((a, b) => a.minScore - b.minScore);
  const first = ladder[0];
  if (!first) throw new Error('Trust policy is empty');
  const level = verified ? (ladder.findLast((l) => score >= l.minScore) ?? first) : first;
  const following = ladder[ladder.indexOf(level) + 1];
  return {
    score,
    level,
    next: following ? { level: following, pointsNeeded: Math.max(0, following.minScore - score) } : null,
    needsReview: live.some((e) => trustReasons[e.reason] <= -25),
  };
}

export type CarryRefusal = 'not_verified' | 'parcel_value' | 'parcel_count' | 'cash_limit';
export function checkTrustLimits(
  input: { verified: boolean; level: TrustLevel; carrying: number; cashHeld: number },
  parcel: { declaredValue: number; cod: number },
): CarryRefusal | null {
  if (!input.verified) return 'not_verified';
  if (parcel.declaredValue > input.level.maxParcelValue) return 'parcel_value';
  if (input.carrying + 1 > input.level.maxParcels) return 'parcel_count';
  if (parcel.cod > 0 && input.cashHeld + parcel.cod > input.level.maxCashHeld) return 'cash_limit';
  return null;
}
