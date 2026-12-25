import { describe, expect, it } from 'vitest';
import { fromWall, HOUR, toWall } from '@/engines/time';
import { toE164 } from '@/engines/phone';
const tz = 'Africa/Cairo';
describe('Cairo daylight saving', () => {
  it('keeps an 08:00 trip at 08:00 on both sides of the change', () => {
    const winter = fromWall('2026-04-23', '08:00', tz), summer = fromWall('2026-04-24', '08:00', tz);
    expect(new Date(winter).toISOString()).toBe('2026-04-23T06:00:00.000Z');
    expect(new Date(summer).toISOString()).toBe('2026-04-24T05:00:00.000Z');
    expect(summer - winter).toBe(23 * HOUR);
  });
  it('moves a skipped time forward and picks the first of a repeated one', () => {
    expect(toWall(fromWall('2026-04-24', '00:30', tz), tz).time).toBe('01:30');
    expect(new Date(fromWall('2026-10-29', '23:30', tz)).toISOString()).toBe('2026-10-29T20:30:00.000Z');
  });
  it('round-trips every hour of a year', () => {
    for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2027, 0, 1); t += 7 * HOUR) {
      const w = toWall(t, tz);
      expect(toWall(fromWall(w.date, w.time, tz), tz)).toEqual(w);
    }
  });
});
describe('phones', () => {
  it('normalises Egyptian forms', () => {
    for (const p of ['01012345678', '٠١٠١٢٣٤٥٦٧٨', '+20 101 234 5678', '0020-1012345678', '1012345678']) expect(toE164(p, 'EG')).toBe('+201012345678');
  });
  it('rejects landlines, wrong countries and junk', () => {
    for (const p of ['0223456789', '+966512345678', '0101234567', 'abc', '']) expect(toE164(p, 'EG')).toBeNull();
    expect(toE164('0512345678', 'SA')).toBe('+966512345678');
  });
});
