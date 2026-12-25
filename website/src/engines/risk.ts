import { distanceMeters, type LatLng } from './geo';
import { HOUR } from './time';

export type RiskSignal =
  | { code: 'impossible_travel'; kmh: number }
  | { code: 'seal_mismatch'; expected: string; seen: string }
  | { code: 'repeated_failure'; count: number }
  | { code: 'self_dealing'; shared: 'user' | 'phone' | 'payout_account' };

type Person = { userId?: string | null; phone?: string | null; payoutAccount?: string | null };
export type RiskInput = {
  scans: readonly (LatLng & { at: number })[];
  expectedSeal?: string; seenSeal?: string;
  failuresLast30Days: number;
  commuter?: Person; sender?: Person; recipient?: Person;
};

const MAX_KMH = 140;
const FAILURES = 3;

/** Signals go to a person with their reasons. Nothing here blocks anyone. */
export function riskSignals(i: RiskInput): RiskSignal[] {
  const out: RiskSignal[] = [];
  const scans = [...i.scans].sort((a, b) => a.at - b.at);
  let fastest = 0;
  for (let n = 1; n < scans.length; n++) {
    const a = scans[n - 1]!, b = scans[n]!;
    const km = distanceMeters(a, b) / 1000;
    // Short hops are GPS noise; one minute is the shortest interval considered.
    if (km > 1) fastest = Math.max(fastest, km / (Math.max(b.at - a.at, 60_000) / HOUR));
  }
  if (fastest > MAX_KMH) out.push({ code: 'impossible_travel', kmh: Math.round(fastest) });
  if (i.expectedSeal && i.seenSeal && i.expectedSeal !== i.seenSeal) out.push({ code: 'seal_mismatch', expected: i.expectedSeal, seen: i.seenSeal });
  if (i.failuresLast30Days >= FAILURES) out.push({ code: 'repeated_failure', count: i.failuresLast30Days });
  for (const other of [i.sender, i.recipient]) {
    const c = i.commuter;
    if (!c || !other) continue;
    const shared = c.userId && c.userId === other.userId ? 'user' : c.phone && c.phone === other.phone ? 'phone'
      : c.payoutAccount && c.payoutAccount === other.payoutAccount ? 'payout_account' : null;
    if (shared) { out.push({ code: 'self_dealing', shared }); break; }
  }
  return out;
}
