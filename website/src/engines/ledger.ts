/** Double-entry lines in minor units: debit is positive, credit is negative. */
export type LedgerLine = { account: string; amount: number };
export type LedgerTransaction = { key: string; kind: string; currency: string; lines: LedgerLine[] };

export function balanced(t: LedgerTransaction): LedgerTransaction {
  if (t.lines.length < 2) throw new Error(`Transaction ${t.key} needs at least two lines`);
  if (t.lines.some((l) => !Number.isSafeInteger(l.amount) || l.amount === 0)) throw new Error(`Transaction ${t.key} has an invalid amount`);
  const total = t.lines.reduce((a, l) => a + l.amount, 0);
  if (total !== 0) throw new Error(`Transaction ${t.key} is out of balance by ${total}`);
  return t;
}

export const reverse = (t: LedgerTransaction): LedgerTransaction =>
  balanced({ ...t, key: `${t.key}:reversal`, kind: `${t.kind}_reversal`, lines: t.lines.map((l) => ({ ...l, amount: -l.amount })) });

export const accounts = {
  commuterCash: (id: string) => `commuter:${id}:cash_held`,
  commuterPayable: (id: string) => `commuter:${id}:payable`,
  pointCash: (id: string) => `point:${id}:cash_held`,
  companyPayable: (id: string) => `company:${id}:payable`,
  pointPayable: (id: string) => `point:${id}:payable`,
  claimsReserve: 'platform:claims_reserve',
  revenue: 'platform:revenue',
  bank: 'platform:bank',
} as const;

export function balances(transactions: readonly LedgerTransaction[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const t of transactions) for (const l of t.lines) out.set(l.account, (out.get(l.account) ?? 0) + l.amount);
  return out;
}
