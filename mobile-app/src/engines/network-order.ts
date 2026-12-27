// Copied from website/src/engines/network-order.ts by website/scripts/sync-contract.mjs. Edit it there.
/** The next people are asked when nobody has accepted for this long. */
export const STAGE_MIN = 10;
/** After two hours everyone allowed to see the parcel has been asked. */
export const LAST_STAGE = 12;
export type NetworkPerson = { group: string | null; priority: number; isOwnCourier: boolean };
export type NetworkRules = { mode: 'open' | 'private' | 'private_then_open'; ownCouriersFirst: boolean; group: string | null };

export const stageAt = (confirmedAt: number, now: number): number => Math.max(0, Math.min(LAST_STAGE, Math.floor((now - confirmedAt) / (STAGE_MIN * 60_000))));
/** True when this company's parcels are not simply shown to everyone at once. */
export const isStaged = (r: NetworkRules): boolean => r.mode !== 'open' || r.ownCouriersFirst || r.group !== null;

/** Own couriers, then the chosen group, then by priority. In the open network a priority means nothing, because nobody waits for it. */
function rank(p: NetworkPerson | undefined, r: NetworkRules): number {
  const own = r.ownCouriersFirst && p?.isOwnCourier ? 0 : 1, group = r.group !== null && p?.group === r.group ? 0 : 1;
  return own * 10_000 + group * 1000 + (r.mode === 'open' ? 0 : p?.priority ?? 999);
}
/**
 * Who may be asked at this stage. Stages are counted over the people whose trip really fits,
 * so nobody waits for a courier who is not going that way.
 */
export function askNow<T extends { commuterId: string }>(matches: readonly T[], people: ReadonlyMap<string, NetworkPerson>, rules: NetworkRules, stage: number): T[] {
  if (stage >= LAST_STAGE) return [...matches];
  const of = (m: T): number => rank(people.get(m.commuterId), rules);
  const open = new Set([...new Set(matches.map(of))].sort((a, b) => a - b).slice(0, stage + 1));
  // The sort is stable, so the best match still comes first among equals.
  return matches.filter((m) => open.has(of(m))).sort((a, b) => of(a) - of(b));
}
