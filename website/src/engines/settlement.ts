import { accounts as a, balanced, type LedgerLine, type LedgerTransaction } from './ledger';

export type SettledShipment = {
  id: string; companyId: string; currency: string; cod: number;
  companyPrice: number; platformFee: number;
  /** One entry per leg; the payouts add up to the snapshot payout. */
  payouts: readonly { commuterId: string; amount: number }[];
  pointFees: readonly { pointId: string; amount: number }[];
};
const lines = (l: LedgerLine[]): LedgerLine[] => l.filter((x) => x.amount !== 0);

/** Whoever hands the parcel over, a commuter or a point, now holds the company's cash. */
export function cashCollected(s: Pick<SettledShipment, 'id' | 'companyId' | 'currency' | 'cod'>, cashAccount: string): LedgerTransaction | null {
  if (s.cod === 0) return null;
  return balanced({ key: `cod:${s.id}`, kind: 'cod_collected', currency: s.currency, lines: [
    { account: cashAccount, amount: s.cod }, { account: a.companyPayable(s.companyId), amount: -s.cod },
  ] });
}

export function cashDeposited(key: string, cashAccount: string, amount: number, currency: string): LedgerTransaction {
  if (amount <= 0) throw new RangeError('A deposit must be positive');
  return balanced({ key: `deposit:${key}`, kind: 'cash_deposited', currency, lines: [
    { account: a.bank, amount }, { account: cashAccount, amount: -amount },
  ] });
}

/** Splits the company's price between commuters, points and the platform. */
export function settleShipment(s: SettledShipment): LedgerTransaction {
  return balanced({ key: `settle:${s.id}`, kind: 'shipment_settled', currency: s.currency, lines: lines([
    { account: a.companyPayable(s.companyId), amount: s.companyPrice },
    ...s.payouts.map((p) => ({ account: a.commuterPayable(p.commuterId), amount: -p.amount })),
    ...s.pointFees.map((p) => ({ account: a.pointPayable(p.pointId), amount: -p.amount })),
    { account: a.revenue, amount: -s.platformFee },
  ]) });
}

export function payOut(key: string, account: string, amount: number, currency: string): LedgerTransaction {
  if (amount <= 0) throw new RangeError('A payout must be positive');
  return balanced({ key: `payout:${key}`, kind: 'payout', currency, lines: [
    { account, amount }, { account: a.bank, amount: -amount },
  ] });
}

/** Payable accounts are credits (negative). Open claims are kept back; nothing below the minimum goes out. */
export function payoutBatch(
  payable: readonly { account: string; balance: number; openClaims: number }[], minimum: number,
): { account: string; amount: number }[] {
  return payable
    .map((p) => ({ account: p.account, amount: -p.balance - p.openClaims }))
    .filter((p) => p.amount >= Math.max(1, minimum));
}
