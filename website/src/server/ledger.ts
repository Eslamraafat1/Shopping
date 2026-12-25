import { eq, sql } from 'drizzle-orm';
import type { Tx, Database } from '@/db/client';
import { ledgerAccounts, ledgerEntries } from '@/db/schema';
import { balanced, type LedgerTransaction } from '@/engines/ledger';

type OwnerKind = (typeof ledgerAccounts.$inferInsert)['ownerKind'];

function owner(key: string): { ownerKind: OwnerKind; ownerId: string | null } {
  const [kind, id] = key.split(':');
  if (kind === 'platform') return { ownerKind: 'platform', ownerId: null };
  if ((kind === 'company' || kind === 'commuter' || kind === 'point') && id) return { ownerKind: kind, ownerId: id };
  throw new Error(`Unknown ledger account ${key}`);
}

/** Posts a balanced transaction once. Returns false when the same key was already posted. */
export async function post(tx: Tx, t: LedgerTransaction, shipmentId?: string): Promise<boolean> {
  balanced(t);
  await tx.insert(ledgerAccounts)
    .values(t.lines.map((l) => ({ key: l.account, currency: t.currency, ...owner(l.account) })))
    .onConflictDoNothing();
  const rows = await tx.insert(ledgerEntries)
    .values(t.lines.map((l) => ({
      transactionKey: t.key, kind: t.kind, accountKey: l.account, amount: l.amount, currency: t.currency, shipmentId: shipmentId ?? null,
    })))
    .onConflictDoNothing()
    .returning({ id: ledgerEntries.id });
  if (rows.length !== 0 && rows.length !== t.lines.length) throw new Error(`Ledger key ${t.key} was reused for a different transaction`);
  return rows.length > 0;
}

export async function balanceOf(db: Database | Tx, account: string): Promise<number> {
  const [row] = await db.select({ total: sql<string>`coalesce(sum(${ledgerEntries.amount}), 0)` })
    .from(ledgerEntries).where(eq(ledgerEntries.accountKey, account));
  return Number(row?.total ?? 0);
}
