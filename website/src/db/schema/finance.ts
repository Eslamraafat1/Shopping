import { index, jsonb, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { createdAt, currency, id, instant, minor } from './_shared';
import { companies } from './companies';
import { points } from './geography';
import { commuters } from './people';
import { shipments } from './shipments';

export const codCollections = pgTable('cod_collections', {
  id: id(),
  shipmentId: text('shipment_id').notNull().unique().references(() => shipments.id),
  companyId: text('company_id').notNull().references(() => companies.id),
  /** Exactly one of commuter and point holds the cash. */
  commuterId: text('commuter_id').references(() => commuters.id),
  pointId: text('point_id').references(() => points.id),
  amount: minor('amount').notNull(),
  currency: currency(),
  status: text('status', { enum: ['held', 'deposited', 'reconciled'] }).notNull().default('held'),
  collectedAt: instant('collected_at').notNull(),
  depositedAt: instant('deposited_at'),
}, (t) => [index('cod_commuter_idx').on(t.commuterId, t.status), index('cod_company_idx').on(t.companyId)]);

export const ledgerAccounts = pgTable('ledger_accounts', {
  /** The engine's account name, such as `company:<id>:payable`. */
  key: text('key').primaryKey(),
  ownerKind: text('owner_kind', { enum: ['platform', 'company', 'commuter', 'point'] }).notNull(),
  ownerId: text('owner_id'),
  currency: currency(),
  createdAt: createdAt(),
}, (t) => [index('ledger_accounts_owner_idx').on(t.ownerKind, t.ownerId)]);

/** Append-only: a trigger refuses updates and deletes, and checks each transaction balances at commit. */
export const ledgerEntries = pgTable('ledger_entries', {
  id: id(),
  transactionKey: text('transaction_key').notNull(),
  kind: text('kind').notNull(),
  accountKey: text('account_key').notNull().references(() => ledgerAccounts.key),
  amount: minor('amount').notNull(),
  currency: currency(),
  shipmentId: text('shipment_id').references(() => shipments.id),
  createdAt: createdAt(),
}, (t) => [
  uniqueIndex('ledger_entries_unique').on(t.transactionKey, t.accountKey),
  index('ledger_entries_account_idx').on(t.accountKey, t.createdAt),
  index('ledger_entries_shipment_idx').on(t.shipmentId),
]);

export const payouts = pgTable('payouts', {
  id: id(),
  accountKey: text('account_key').notNull().references(() => ledgerAccounts.key),
  companyId: text('company_id').references(() => companies.id),
  commuterId: text('commuter_id').references(() => commuters.id),
  amount: minor('amount').notNull(),
  currency: currency(),
  status: text('status', { enum: ['requested', 'processing', 'paid', 'failed'] }).notNull().default('requested'),
  idempotencyKey: text('idempotency_key').notNull().unique(),
  provider: text('provider').notNull(),
  providerRef: text('provider_ref'),
  createdAt: createdAt(),
  paidAt: instant('paid_at'),
}, (t) => [index('payouts_status_idx').on(t.status), index('payouts_company_idx').on(t.companyId), index('payouts_commuter_idx').on(t.commuterId)]);

export const payments = pgTable('payments', {
  id: id(),
  companyId: text('company_id').notNull().references(() => companies.id),
  purpose: text('purpose', { enum: ['invoice', 'subscription', 'top_up'] }).notNull(),
  amount: minor('amount').notNull(),
  currency: currency(),
  status: text('status', { enum: ['pending', 'paid', 'failed', 'refunded'] }).notNull().default('pending'),
  provider: text('provider').notNull(),
  providerRef: text('provider_ref'),
  idempotencyKey: text('idempotency_key').notNull().unique(),
  createdAt: createdAt(),
}, (t) => [index('payments_company_idx').on(t.companyId), uniqueIndex('payments_provider_ref_unique').on(t.provider, t.providerRef)]);

export const invoices = pgTable('invoices', {
  id: id(),
  companyId: text('company_id').notNull().references(() => companies.id),
  number: text('number').notNull().unique(),
  periodStart: text('period_start').notNull(),
  periodEnd: text('period_end').notNull(),
  total: minor('total').notNull(),
  currency: currency(),
  lines: jsonb('lines').$type<{ label: string; quantity: number; amount: number }[]>().notNull(),
  status: text('status', { enum: ['open', 'paid', 'void'] }).notNull().default('open'),
  createdAt: createdAt(),
}, (t) => [index('invoices_company_idx').on(t.companyId)]);
