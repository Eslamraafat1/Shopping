import type { Size, WorkMode } from './parcel';

/** All amounts are minor units. */
export type PricingRule = {
  id: string;
  base: Record<Size, number>;
  perKm: number;
  freeKm: number;
  platformFee: number;
  pointFee: number;
  minPayout: number;
  minMargin: number;
  modeSurchargeBp: Record<WorkMode, number>;
  codFeeBp: number;
};
export type PriceInput = {
  size: Size; km: number; mode: WorkMode; pointCount: number; cod: number;
  planDiscountBp?: number; volumeDiscountBp?: number;
  /** A private network can set its own payout for its commuters. */
  privatePayout?: number;
};
export type Price = {
  ruleId: string; companyPrice: number; commuterPayout: number; pointFee: number; platformFee: number;
  /** Fixed pay when one of the company's own people carries it. The company then pays this instead of `commuterPayout`. */
  networkPayout?: number;
  warnings: ('payout_below_minimum' | 'margin_below_minimum')[];
};

export const defaultPricing: PricingRule = {
  id: 'cairo-launch',
  base: { S: 3500, M: 4500, L: 6500 },
  perKm: 60,
  freeKm: 8,
  platformFee: 1000,
  pointFee: 300,
  minPayout: 1500,
  minMargin: 500,
  modeSurchargeBp: { route: 0, on_demand: 2500, full_time: 1000 },
  codFeeBp: 50,
};

/** The price when the company's own person carries it, known from the start like the other one. */
export const networkPrice = (p: Price): number | null => (p.networkPayout === undefined || p.networkPayout === p.commuterPayout ? null : p.companyPrice - p.commuterPayout + p.networkPayout);

const bp = (amount: number, basis: number): number => Math.round((amount * basis) / 10_000);

/**
 * company price = commuter payout + point fee + platform fee, always exactly.
 * A discount comes out of the platform fee first: the commuter does not pay for a company's plan.
 */
export function priceShipment(rule: PricingRule, i: PriceInput): Price {
  if (!(i.km >= 0) || i.cod < 0 || i.pointCount < 0) throw new RangeError('Invalid pricing input');
  const distance = Math.round(Math.max(0, i.km - rule.freeKm) * rule.perKm);
  const list = rule.base[i.size] + distance;
  const full = list + bp(list, rule.modeSurchargeBp[i.mode]);
  const pointFee = rule.pointFee * i.pointCount;
  const codFee = bp(i.cod, rule.codFeeBp);
  const discountBp = Math.min(10_000, (i.planDiscountBp ?? 0) + (i.volumeDiscountBp ?? 0));
  const discount = Math.min(bp(full, discountBp), rule.platformFee);
  const commuterPayout = i.privatePayout ?? Math.max(0, full - pointFee - rule.platformFee);
  const platformFee = rule.platformFee - discount + codFee;
  const companyPrice = commuterPayout + pointFee + platformFee;
  const warnings: Price['warnings'] = [];
  if (commuterPayout < rule.minPayout) warnings.push('payout_below_minimum');
  if (platformFee < rule.minMargin) warnings.push('margin_below_minimum');
  return { ruleId: rule.id, companyPrice, commuterPayout, pointFee, platformFee, warnings };
}
