import { describe, expect, it } from 'vitest';
import { checkTrustLimits, defaultTrustPolicy, evaluateTrust, type TrustEvent } from '@/engines/trust';
import { activeMode, type WorkRule } from '@/engines/work-modes';
import { defaultPricing, priceShipment } from '@/engines/pricing';
import { handOver, holder, type CustodyRecord, type HandoverInput, type Party } from '@/engines/custody';
import { accounts, balanced, balances, reverse } from '@/engines/ledger';
import { cashCollected, cashDeposited, payOut, payoutBatch, settleShipment } from '@/engines/settlement';
import { riskSignals } from '@/engines/risk';
import { sizes, workModes } from '@/engines/parcel';
import { at, tz } from './fixtures';
const ev = (reason: TrustEvent['reason'], n = 1): TrustEvent[] => Array.from({ length: n }, () => ({ reason, at: 0 }));
describe('trust', () => {
  it('climbs with history and needs verification', () => {
    expect(evaluateTrust(true, ev('delivered_on_time', 10)).level.level).toBe(2);
    expect(evaluateTrust(false, ev('delivered_on_time', 100)).level.level).toBe(1);
  });
  it('costs nothing to refuse, drops on fault, and an appeal restores', () => {
    const base = ev('delivered_on_time', 30);
    expect(evaluateTrust(true, [...base, ...ev('refused_before_pickup', 50)]).score).toBe(60);
    const lost = evaluateTrust(true, [...base, ...ev('parcel_lost_at_fault')]);
    expect(lost).toMatchObject({ score: 0, needsReview: true });
    expect(evaluateTrust(true, [...base, { reason: 'parcel_lost_at_fault', at: 0, reversed: true }])).toMatchObject({ score: 60, needsReview: false });
  });
  it('checks each limit at its edge', () => {
    const c = { verified: true, level: defaultTrustPolicy[1]!, carrying: 1, cashHeld: 40_000 };
    expect(checkTrustLimits(c, { declaredValue: 100_000, cod: 60_000 })).toBeNull();
    expect(checkTrustLimits(c, { declaredValue: 100_001, cod: 0 })).toBe('parcel_value');
    expect(checkTrustLimits(c, { declaredValue: 1, cod: 60_001 })).toBe('cash_limit');
    expect(checkTrustLimits({ ...c, carrying: 2 }, { declaredValue: 1, cod: 0 })).toBe('parcel_count');
  });
});
describe('work modes', () => {
  const r = (id: string, mode: WorkRule['mode'], start: number, end: number, days = [0, 1, 2, 3, 4, 5, 6]): WorkRule => ({ id, mode, start, end, days, maxParcels: 2 });
  const s = { rules: [r('wide', 'full_time', 480, 1200), r('narrow', 'route', 540, 600)], daysOff: ['2026-12-28'], paused: false };
  it('lets the more specific rule win', () => {
    expect(activeMode(s, at('09:30'), tz)?.mode).toBe('route');
    expect(activeMode(s, at('10:00'), tz)?.mode).toBe('full_time');
    expect(activeMode(s, at('20:00'), tz)).toBeNull();
  });
  it('honours days off and pause', () => {
    expect(activeMode(s, at('09:30', '2026-12-28'), tz)).toBeNull();
    expect(activeMode({ ...s, paused: true }, at('09:30'), tz)).toBeNull();
  });
  it('runs past midnight from the day it started', () => {
    const night = { rules: [r('n', 'on_demand', 1320, 120, [0])], daysOff: [], paused: false };
    expect(activeMode(night, at('23:00', '2026-12-27'), tz)?.mode).toBe('on_demand');
    expect(activeMode(night, at('01:00', '2026-12-28'), tz)?.mode).toBe('on_demand');
    expect(activeMode(night, at('01:00', '2026-12-27'), tz)).toBeNull();
  });
});
describe('pricing', () => {
  it('always adds up in whole piastres', () => {
    for (const size of sizes) for (const mode of workModes) for (const km of [0, 7.9, 13.37, 41.113]) for (const planDiscountBp of [0, 333, 2000]) for (const cod of [0, 12_345]) {
      const p = priceShipment(defaultPricing, { size, mode, km, pointCount: 2, cod, planDiscountBp });
      expect(p.commuterPayout + p.pointFee + p.platformFee).toBe(p.companyPrice);
      Object.values(p).filter((v) => typeof v === 'number').forEach((v) => expect(Number.isSafeInteger(v)).toBe(true));
    }
  });
  it('does not charge the commuter for a company discount', () => {
    const i = { size: 'M', mode: 'route', km: 10, pointCount: 1, cod: 0 } as const;
    expect(priceShipment(defaultPricing, { ...i, planDiscountBp: 1500 }).commuterPayout).toBe(priceShipment(defaultPricing, i).commuterPayout);
  });
  it('warns about a low payout and margin', () => {
    expect(priceShipment(defaultPricing, { size: 'S', mode: 'route', km: 1, pointCount: 0, cod: 0, privatePayout: 500, planDiscountBp: 5000 }).warnings)
      .toEqual(['payout_below_minimum', 'margin_below_minimum']);
  });
});
describe('custody', () => {
  const shop: Party = { kind: 'company', id: 'co' }, rider: Party = { kind: 'commuter', id: 'c' }, buyer: Party = { kind: 'recipient', id: 'r' };
  const step = (o: Partial<HandoverInput> = {}): HandoverInput => ({ from: shop, to: rider, sealNumber: 'B1', sealIntact: true, codeMatches: true, at: 10, pointId: null, clientKey: 'k1', ...o });
  const chain: CustodyRecord[] = [{ from: shop, to: rider, sealNumber: 'B1', at: 10, pointId: null, clientKey: 'k1' }];
  it('has one holder and ignores a replay', () => {
    expect(holder(shop, [])).toEqual(shop);
    expect(holder(shop, chain)).toEqual(rider);
    expect(handOver(shop, 'B1', chain, step())).toMatchObject({ ok: true, replay: true });
  });
  it('refuses every broken handover', () => {
    const err = (c: CustodyRecord[], o: Partial<HandoverInput>) => { const r = handOver(shop, 'B1', c, step({ clientKey: 'k2', ...o })); return r.ok ? null : r.error; };
    expect(err(chain, {})).toBe('not_holder');
    expect(err([], { to: shop })).toBe('same_party');
    expect(err([], { sealNumber: 'X' })).toBe('seal_mismatch');
    expect(err([], { sealIntact: false })).toBe('seal_broken');
    expect(err([], { codeMatches: false })).toBe('wrong_code');
    expect(err(chain, { from: rider, to: buyer, at: 5 })).toBe('time_reversed');
    expect(err(chain, { from: rider, to: buyer, at: 20 })).toBeNull();
  });
});
describe('ledger and settlement', () => {
  const s = { id: 's', companyId: 'co', currency: 'EGP', cod: 60_000, companyPrice: 5000, platformFee: 1000,
    payouts: [{ commuterId: 'a', amount: 2000 }, { commuterId: 'b', amount: 1700 }], pointFees: [{ pointId: 'p', amount: 300 }] };
  it('ends with everyone paid and the platform holding its fee', () => {
    const t = [cashCollected(s, accounts.commuterCash('b'))!, settleShipment(s), cashDeposited('1', accounts.commuterCash('b'), 60_000, 'EGP'), payOut('1', accounts.companyPayable('co'), 55_000, 'EGP'),
      payOut('2', accounts.commuterPayable('a'), 2000, 'EGP'), payOut('3', accounts.commuterPayable('b'), 1700, 'EGP'), payOut('4', accounts.pointPayable('p'), 300, 'EGP')];
    const b = balances(t);
    expect([...b.values()].reduce((x, y) => x + y, 0)).toBe(0);
    expect(b.get(accounts.bank)).toBe(1000);
    expect(b.get(accounts.revenue)).toBe(-1000);
    for (const [k, v] of b) if (![accounts.bank, accounts.revenue].includes(k as never)) expect(v).toBe(0);
  });
  it('rejects a split that does not add up and reverses cleanly', () => {
    expect(() => settleShipment({ ...s, platformFee: 999 })).toThrow(/out of balance/);
    expect(() => balanced({ key: 'x', kind: 'x', currency: 'EGP', lines: [{ account: 'a', amount: 1 }] })).toThrow();
    const t = settleShipment(s);
    expect([...balances([t, reverse(t)]).values()].every((v) => v === 0)).toBe(true);
  });
  it('keeps open claims back', () => {
    expect(payoutBatch([{ account: 'a', balance: -9000, openClaims: 4000 }, { account: 'b', balance: -3000, openClaims: 0 }, { account: 'c', balance: 500, openClaims: 0 }], 4000))
      .toEqual([{ account: 'a', amount: 5000 }]);
  });
});
describe('risk', () => {
  it('flags with reasons and stays quiet on a normal trip', () => {
    const quiet = { scans: [{ lat: 30, lng: 31, at: 0 }, { lat: 30.1, lng: 31, at: 1_800_000 }], failuresLast30Days: 1 };
    expect(riskSignals(quiet)).toEqual([]);
    expect(riskSignals({ ...quiet, scans: [{ lat: 30, lng: 31, at: 0 }, { lat: 31.2, lng: 29.9, at: 600_000 }], expectedSeal: 'A', seenSeal: 'B',
      failuresLast30Days: 3, commuter: { phone: '+201' }, recipient: { phone: '+201' } }).map((x) => x.code))
      .toEqual(['impossible_travel', 'seal_mismatch', 'repeated_failure', 'self_dealing']);
  });
});
