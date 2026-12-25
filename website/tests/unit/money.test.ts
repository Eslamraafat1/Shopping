import { describe, expect, it } from 'vitest';
import { add, allocate, money, percentage, sum } from '@/engines/money';

describe('money', () => {
  it('refuses fractions and mixed currencies', () => {
    expect(() => money(10.5)).toThrow(RangeError);
    expect(() => add(money(1), money(1, 'SAR'))).toThrow(TypeError);
  });
  it('rounds half away from zero, both signs', () => {
    expect(percentage(money(50), 100).amount).toBe(1);
    expect(percentage(money(-50), 100).amount).toBe(-1);
    expect(percentage(money(49), 100).amount).toBe(0);
  });
  it('allocates without losing or inventing a piastre', () => {
    for (let amount = -500; amount <= 500; amount += 7) {
      for (const weights of [[1, 1, 1], [70, 20, 10], [0, 3, 7], [1]]) {
        const parts = allocate(money(amount), weights);
        expect(sum(parts).amount).toBe(amount);
        weights.forEach((w, i) => w === 0 && expect(parts[i]!.amount).toBe(0));
      }
    }
  });
});
