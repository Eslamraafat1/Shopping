/** Money is integer minor units plus a currency. All rounding happens in this file. */
export type Currency = 'EGP' | 'SAR' | 'AED';
export type Money = { readonly amount: number; readonly currency: Currency };

export function money(amount: number, currency: Currency = 'EGP'): Money {
  if (!Number.isSafeInteger(amount)) throw new RangeError(`Money must be integer minor units, got ${amount}`);
  return { amount, currency };
}

function sameCurrency(a: Money, b: Money): void {
  if (a.currency !== b.currency) throw new TypeError(`Currency mismatch: ${a.currency} and ${b.currency}`);
}

export function add(a: Money, b: Money): Money {
  sameCurrency(a, b);
  return money(a.amount + b.amount, a.currency);
}

export function subtract(a: Money, b: Money): Money {
  sameCurrency(a, b);
  return money(a.amount - b.amount, a.currency);
}

export function sum(items: readonly Money[], currency: Currency = 'EGP'): Money {
  return items.reduce(add, money(0, currency));
}

/** Basis points (1/100 of a percent), rounded half away from zero. */
export function percentage(value: Money, basisPoints: number): Money {
  if (!Number.isInteger(basisPoints)) throw new RangeError('Basis points must be an integer');
  const raw = BigInt(value.amount) * BigInt(basisPoints);
  const half = raw < 0n ? -5000n : 5000n;
  return money(Number((raw + half) / 10000n), value.currency);
}

/** Splits by integer weights with the largest-remainder rule, so parts always add up exactly. */
export function allocate(value: Money, weights: readonly number[]): Money[] {
  if (weights.length === 0 || weights.some((w) => !Number.isInteger(w) || w < 0)) {
    throw new RangeError('Weights must be non-negative integers');
  }
  const total = weights.reduce((a, b) => a + b, 0);
  if (total === 0) throw new RangeError('At least one weight must be positive');
  const sign = value.amount < 0 ? -1 : 1;
  const absolute = BigInt(Math.abs(value.amount));
  const parts = weights.map((w, index) => {
    const scaled = absolute * BigInt(w);
    return { index, floor: Number(scaled / BigInt(total)), rest: Number(scaled % BigInt(total)) };
  });
  let left = Math.abs(value.amount) - parts.reduce((a, p) => a + p.floor, 0);
  for (const part of [...parts].sort((a, b) => b.rest - a.rest || a.index - b.index)) {
    if (left <= 0) break;
    part.floor += 1;
    left -= 1;
  }
  return parts.map((p) => money(sign * p.floor || 0, value.currency));
}

export function formatMoney(value: Money, locale: 'ar' | 'en'): string {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-EG', {
    style: 'currency',
    currency: value.currency,
    minimumFractionDigits: value.amount % 100 === 0 ? 0 : 2,
  }).format(value.amount / 100);
}
