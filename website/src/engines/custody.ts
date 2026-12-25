export type PartyKind = 'company' | 'commuter' | 'point' | 'recipient' | 'carrier';
export type Party = { kind: PartyKind; id: string };
export type CustodyRecord = {
  from: Party; to: Party; sealNumber: string; at: number; pointId: string | null;
  clientKey: string;
};
export type HandoverInput = {
  from: Party; to: Party; sealNumber: string; sealIntact: boolean;
  codeMatches: boolean; at: number; pointId: string | null; clientKey: string;
};
export type HandoverError = 'not_holder' | 'same_party' | 'seal_mismatch' | 'seal_broken' | 'wrong_code' | 'time_reversed';

const same = (a: Party, b: Party): boolean => a.kind === b.kind && a.id === b.id;

/** The chain is the truth: exactly one party holds the parcel, the last receiver. */
export const holder = (sender: Party, chain: readonly CustodyRecord[]): Party => chain.at(-1)?.to ?? sender;

export function handOver(
  sender: Party, seal: string, chain: readonly CustodyRecord[], input: HandoverInput,
): { ok: true; record: CustodyRecord; replay: boolean } | { ok: false; error: HandoverError } {
  // A phone that was offline may send the same step twice.
  const earlier = chain.find((r) => r.clientKey === input.clientKey);
  if (earlier) return { ok: true, record: earlier, replay: true };
  if (same(input.from, input.to)) return { ok: false, error: 'same_party' };
  if (!same(holder(sender, chain), input.from)) return { ok: false, error: 'not_holder' };
  if (input.sealNumber !== seal) return { ok: false, error: 'seal_mismatch' };
  if (!input.sealIntact) return { ok: false, error: 'seal_broken' };
  if (!input.codeMatches) return { ok: false, error: 'wrong_code' };
  const last = chain.at(-1);
  if (last && input.at < last.at) return { ok: false, error: 'time_reversed' };
  const { from, to, sealNumber, at, pointId, clientKey } = input;
  return { ok: true, replay: false, record: { from, to, sealNumber, at, pointId, clientKey } };
}
