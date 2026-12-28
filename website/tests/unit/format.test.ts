import { describe, expect, it } from 'vitest';
import { money, num, percent } from '@/lib/format';

const tag = { ar: 'ar-EG', en: 'en-GB' } as const, tried = [0, 1, 7, 12, 99, 100, 999, 1000, 1234, 99_999, 1_234_567, -1, -45, -1200, 0.5, 2.25, 1234.5, 966.75, -3.1];
describe('numbers written by hand match the browser', () => {
  for (const l of ['ar', 'en'] as const) it(l, () => {
    for (const n of tried) for (const d of [0, 1, 2]) if (Math.abs(n) >= 1 || n === 0 || d > 0) expect(num(n, l, d)).toBe(new Intl.NumberFormat(tag[l], { maximumFractionDigits: d }).format(n));
    for (const bp of [0, 50, 500, 1000, 3300, 8550, 10_000]) expect(percent(bp, l)).toBe(new Intl.NumberFormat(tag[l], { style: 'percent', maximumFractionDigits: 1 }).format(bp / 10_000));
    for (let m = -100_050; m < 5_000_000; m += 3337) { const n = new Intl.NumberFormat(tag[l], { minimumFractionDigits: m % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(m / 100); expect(money(m, l)).toBe(l === 'ar' ? `${n} جنيه` : `EGP ${n}`); }
  });
});
