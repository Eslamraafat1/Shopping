import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { testDb } from '../test-db';
import { ledgerEntries } from '@/db/schema';
import { balanceOf, post } from '@/server/ledger';
import { cashDeposited } from '@/engines/settlement';
import { accounts } from '@/engines/ledger';

let h: Awaited<ReturnType<typeof testDb>>;
beforeAll(async () => { h = await testDb(); });
afterAll(() => h.close());
const failure = async (p: Promise<unknown>): Promise<string> => {
  try { await p; } catch (e) { return `${(e as Error).message} ${((e as Error).cause as Error | undefined)?.message ?? ''}`; }
  return 'no error';
};

describe('ledger in the database', () => {
  const t = cashDeposited('d1', accounts.commuterCash('c1'), 5000, 'EGP');
  it('posts once, however often it is retried', async () => {
    expect(await h.db.transaction((tx) => post(tx, t))).toBe(true);
    expect(await h.db.transaction((tx) => post(tx, t))).toBe(false);
    expect(await balanceOf(h.db, accounts.bank)).toBe(5000);
    expect(await balanceOf(h.db, accounts.commuterCash('c1'))).toBe(-5000);
  });
  it('refuses to change or delete history', async () => {
    expect(await failure(h.db.update(ledgerEntries).set({ amount: 1 }))).toContain('append-only');
    expect(await failure(h.db.delete(ledgerEntries))).toContain('append-only');
  });
  it('refuses an unbalanced transaction even when the engine is bypassed', async () => {
    const row = { transactionKey: 'bad', kind: 'x', accountKey: accounts.bank, amount: 7 };
    expect(await failure(h.db.transaction(async (tx) => { await tx.insert(ledgerEntries).values(row); }))).toContain('does not balance');
    const [n] = (await h.db.select({ n: sql<string>`count(*)` }).from(ledgerEntries));
    expect(Number(n!.n)).toBe(2);
  });
});
