import { describe, expect, it } from 'vitest';
import { districts, stops, thread, weave } from '@/engines/weave';

describe('the weave simulation', () => {
  it('gives the same city every time', () => expect(weave(1200)).toEqual(weave(1200)));
  it('never loses coverage when people are added', () => { let last = 0; for (const n of [0, 100, 300, 1000, 3000, 10_000]) { const w = weave(n); expect(w.covered).toBeGreaterThanOrEqual(last); last = w.covered; } });
  it('covers little at the start and most of the city at the end', () => { expect(weave(100).covered).toBeLessThan(6); expect(weave(10_000).covered).toBeGreaterThan(20); });
  it('starts and ends each trip at its own districts', () => { for (let i = 0; i < 200; i++) { const t = thread(i), s = stops(t.from, t.to); expect(t.from).not.toBe(t.to); expect(s[0]).toBe(t.from); expect(s.at(-1)).toBe(t.to); } });
  it('has nobody carrying in an empty city', () => { const w = weave(0); expect(w.carriers).toBe(0); expect(w.covered).toBe(0); expect(w.sameDay).toHaveLength(districts.length); });
});
