import { sql } from 'drizzle-orm';
import { boolean, index, integer, jsonb, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { createdAt, currency, id, instant, minor, updatedAt } from './_shared';
import { areas, plans, points } from './geography';
import { commuters, users } from './people';

export const companies = pgTable('companies', {
  id: id(),
  /** A brand ships its own goods; a carrier is a shipping company buying capacity. */
  kind: text('kind', { enum: ['brand', 'carrier'] }).notNull(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  industry: text('industry'),
  phone: text('phone'),
  status: text('status', { enum: ['pending', 'verified', 'suspended'] }).notNull().default('pending'),
  /** Set the first time support approves the company's papers. */
  verifiedAt: instant('verified_at'),
  country: text('country').notNull().default('EG'),
  settings: jsonb('settings').$type<{ networkMode: 'open' | 'private' | 'private_then_open'; ownCouriersFirst: boolean; overflowAfterMin: number }>()
    .notNull().default({ networkMode: 'open', ownCouriersFirst: false, overflowAfterMin: 30 }),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const companyMembers = pgTable('company_members', {
  id: id(),
  companyId: text('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  role: text('role', { enum: ['owner', 'staff', 'carrier_manager'] }).notNull(),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('company_members_unique').on(t.companyId, t.userId), index('company_members_user_idx').on(t.userId)]);

export const companyDocuments = pgTable('company_documents', {
  id: id(),
  companyId: text('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  kind: text('kind', { enum: ['commercial_register', 'tax_card', 'owner_id', 'other'] }).notNull(),
  storageKey: text('storage_key').notNull(),
  status: text('status', { enum: ['pending', 'accepted', 'rejected'] }).notNull().default('pending'),
  deleteAfter: instant('delete_after').notNull(),
  createdAt: createdAt(),
}, (t) => [index('company_documents_company_idx').on(t.companyId)]);

export const companyBranding = pgTable('company_branding', {
  companyId: text('company_id').primaryKey().references(() => companies.id, { onDelete: 'cascade' }),
  displayName: text('display_name').notNull(),
  color: text('color').notNull().default('#1FA9D6'),
  logoKey: text('logo_key'),
  messageAr: text('message_ar'),
  messageEn: text('message_en'),
  updatedAt: updatedAt(),
});

export const privateNetworks = pgTable('private_networks', {
  id: id(),
  companyId: text('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  inviteCodeHash: text('invite_code_hash').unique(),
  payoutOverride: minor('payout_override'),
  createdAt: createdAt(),
}, (t) => [index('private_networks_company_idx').on(t.companyId)]);

export const networkMembers = pgTable('network_members', {
  id: id(),
  companyId: text('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  networkId: text('network_id').notNull().references(() => privateNetworks.id, { onDelete: 'cascade' }),
  commuterId: text('commuter_id').notNull().references(() => commuters.id, { onDelete: 'cascade' }),
  status: text('status', { enum: ['invited', 'requested', 'approved', 'removed'] }).notNull(),
  group: text('group'),
  priority: integer('priority').notNull().default(0),
  isOwnCourier: boolean('is_own_courier').notNull().default(false),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('network_members_unique').on(t.networkId, t.commuterId), index('network_members_company_idx').on(t.companyId)]);

export const carrierCompanies = pgTable('carrier_companies', {
  companyId: text('company_id').primaryKey().references(() => companies.id, { onDelete: 'cascade' }),
  serviceAreaIds: jsonb('service_area_ids').$type<string[]>().notNull().default([]),
  whiteLabel: boolean('white_label').notNull().default(true),
});

export const capacityRequests = pgTable('capacity_requests', {
  id: id(),
  companyId: text('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  areaId: text('area_id').notNull().references(() => areas.id),
  startsOn: text('starts_on').notNull(),
  endsOn: text('ends_on').notNull(),
  dailyVolume: integer('daily_volume').notNull(),
  coveredDaily: integer('covered_daily').notNull().default(0),
  status: text('status', { enum: ['open', 'partly_covered', 'covered', 'closed'] }).notNull().default('open'),
  createdAt: createdAt(),
}, (t) => [index('capacity_requests_company_idx').on(t.companyId)]);

export const pickupAddresses = pgTable('pickup_addresses', {
  id: id(),
  companyId: text('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  label: text('label').notNull(),
  areaId: text('area_id').notNull().references(() => areas.id),
  pointId: text('point_id').references(() => points.id),
  /** Encrypted; shown only to the assigned commuter, only when needed. */
  addressCipher: text('address_cipher'),
  createdAt: createdAt(),
}, (t) => [index('pickup_addresses_company_idx').on(t.companyId)]);

export const subscriptions = pgTable('subscriptions', {
  id: id(),
  companyId: text('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  planId: text('plan_id').notNull().references(() => plans.id),
  status: text('status', { enum: ['trial', 'active', 'past_due', 'cancelled'] }).notNull(),
  renewsAt: instant('renews_at'),
  currency: currency(),
  createdAt: createdAt(),
}, (t) => [index('subscriptions_company_idx').on(t.companyId)]);

export const apiKeys = pgTable('api_keys', {
  id: id(),
  companyId: text('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  prefix: text('prefix').notNull(),
  keyHash: text('key_hash').notNull().unique(),
  testMode: boolean('test_mode').notNull().default(true),
  lastUsedAt: instant('last_used_at'),
  revokedAt: instant('revoked_at'),
  createdAt: createdAt(),
}, (t) => [index('api_keys_company_idx').on(t.companyId)]);

export const webhooks = pgTable('webhooks', {
  id: id(),
  companyId: text('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  secretCipher: text('secret_cipher').notNull(),
  events: jsonb('events').$type<string[]>().notNull(),
  active: boolean('active').notNull().default(true),
  createdAt: createdAt(),
}, (t) => [index('webhooks_company_idx').on(t.companyId)]);

export const webhookDeliveries = pgTable('webhook_deliveries', {
  id: id(),
  webhookId: text('webhook_id').notNull().references(() => webhooks.id, { onDelete: 'cascade' }),
  companyId: text('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  event: text('event').notNull(),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
  status: text('status', { enum: ['pending', 'delivered', 'failed'] }).notNull().default('pending'),
  attempts: integer('attempts').notNull().default(0),
  responseStatus: integer('response_status'),
  nextAttemptAt: instant('next_attempt_at').notNull().defaultNow(),
  createdAt: createdAt(),
}, (t) => [index('webhook_deliveries_due_idx').on(t.status, t.nextAttemptAt), index('webhook_deliveries_company_idx').on(t.companyId)]);

/** A company asks for numbered seals; staff send them, which issues the numbers. */
export const sealRequests = pgTable('seal_requests', {
  id: id(),
  companyId: text('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  requestedBy: text('requested_by').references(() => users.id),
  quantity: integer('quantity').notNull(),
  status: text('status', { enum: ['open', 'issued', 'declined'] }).notNull().default('open'),
  firstNumber: text('first_number'),
  lastNumber: text('last_number'),
  createdAt: createdAt(),
  decidedAt: instant('decided_at'),
}, (t) => [index('seal_requests_status_idx').on(t.status, t.createdAt),
  // One waiting request for each company, so pressing twice is one request.
  uniqueIndex('seal_requests_open_unique').on(t.companyId).where(sql`${t.status} = 'open'`)]);

/** A shop connected to a company. Its orders become draft shipments. */
export const storeConnections = pgTable('store_connections', {
  id: id(),
  companyId: text('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  kind: text('kind', { enum: ['shopify', 'woocommerce'] }).notNull(),
  shopDomain: text('shop_domain').notNull(),
  secretCipher: text('secret_cipher').notNull(),
  originPointId: text('origin_point_id').notNull().references(() => points.id),
  category: text('category').notNull(),
  active: boolean('active').notNull().default(true),
  createdAt: createdAt(),
}, (t) => [index('store_connections_company_idx').on(t.companyId)]);

export const storeOrders = pgTable('store_orders', {
  id: id(),
  connectionId: text('connection_id').notNull().references(() => storeConnections.id, { onDelete: 'cascade' }),
  companyId: text('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  externalId: text('external_id').notNull(),
  number: text('number').notNull(),
  status: text('status', { enum: ['drafted', 'needs_attention'] }).notNull(),
  problem: text('problem'),
  shipmentId: text('shipment_id'),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('store_orders_unique').on(t.connectionId, t.externalId), index('store_orders_company_idx').on(t.companyId)]);
