import { boolean, doublePrecision, index, integer, jsonb, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { sizes, workModes } from '@/engines/parcel';
import { shipmentStates } from '@/engines/shipment-state';
import { createdAt, currency, id, instant, minor, updatedAt } from './_shared';
import { companies, pickupAddresses } from './companies';
import { points } from './geography';
import { commuters, users } from './people';
import { tripInstances } from './trips';

export const shipments = pgTable('shipments', {
  id: id(),
  companyId: text('company_id').notNull().references(() => companies.id),
  /** Unguessable public tracking code. */
  code: text('code').notNull().unique(),
  reference: text('reference'),
  idempotencyKey: text('idempotency_key'),
  state: text('state', { enum: shipmentStates }).notNull().default('draft'),
  /** Where an incident happened, so resolving it can return there. */
  stateBeforeIncident: text('state_before_incident', { enum: shipmentStates }),
  mode: text('mode', { enum: workModes }).notNull().default('route'),
  category: text('category').notNull(),
  description: text('description').notNull(),
  size: text('size', { enum: sizes }).notNull(),
  weightG: integer('weight_g').notNull(),
  declaredValue: minor('declared_value').notNull(),
  cod: minor('cod').notNull().default(0),
  currency: currency(),
  originPointId: text('origin_point_id').notNull().references(() => points.id),
  pickupAddressId: text('pickup_address_id').references(() => pickupAddresses.id, { onDelete: 'set null' }),
  destinationPointId: text('destination_point_id').notNull().references(() => points.id),
  recipientFirstName: text('recipient_first_name').notNull(),
  /** The language of the message and the tracking link. */
  recipientLocale: text('recipient_locale', { enum: ['ar', 'en'] }).notNull().default('ar'),
  recipientPhoneCipher: text('recipient_phone_cipher').notNull(),
  recipientPhoneHash: text('recipient_phone_hash').notNull(),
  handoverCodeCipher: text('handover_code_cipher').notNull(),
  readyAt: instant('ready_at').notNull(),
  deadline: instant('deadline').notNull(),
  promise: text('promise', { enum: ['same_day', 'later', 'none'] }).notNull().default('none'),
  promisedAt: instant('promised_at'),
  /** Price, payout and policy as they were at creation. Never recomputed. */
  priceSnapshot: jsonb('price_snapshot').$type<import('@/engines/pricing').Price>().notNull(),
  policySnapshot: jsonb('policy_snapshot').$type<Record<string, unknown>>().notNull().default({}),
  testMode: boolean('test_mode').notNull().default(false),
  isDemo: boolean('is_demo').notNull().default(false),
  confirmedAt: instant('confirmed_at'),
  /** When a company's own network stopped being enough and the open network was asked. */
  overflowedAt: instant('overflowed_at'),
  /** How many stages of the company's own network have been asked so far. */
  networkStage: integer('network_stage').notNull().default(0),
  /** The people of this group are asked before the rest of the company's network. */
  networkGroup: text('network_group'),
  /** What the company really paid: the price at creation, or the one for its own people, both known then. */
  charged: minor('charged'),
  /** Set once the recipient's name, phone and code have been wiped by the retention job. */
  personalDataRemovedAt: instant('personal_data_removed_at'),
  recipientNotifiedAt: instant('recipient_notified_at'),
  deliveredAt: instant('delivered_at'),
  settledAt: instant('settled_at'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  uniqueIndex('shipments_idempotency_unique').on(t.companyId, t.idempotencyKey),
  index('shipments_company_idx').on(t.companyId, t.createdAt),
  index('shipments_state_idx').on(t.state, t.deadline),
  index('shipments_recipient_idx').on(t.recipientPhoneHash),
]);

export const shipmentLegs = pgTable('shipment_legs', {
  id: id(),
  shipmentId: text('shipment_id').notNull().references(() => shipments.id, { onDelete: 'cascade' }),
  companyId: text('company_id').notNull().references(() => companies.id),
  position: integer('position').notNull(),
  fromPointId: text('from_point_id').notNull().references(() => points.id),
  toPointId: text('to_point_id').notNull().references(() => points.id),
  commuterId: text('commuter_id').references(() => commuters.id),
  tripInstanceId: text('trip_instance_id').references(() => tripInstances.id),
  status: text('status', { enum: ['open', 'offered', 'accepted', 'carrying', 'done', 'failed'] }).notNull().default('open'),
  payout: minor('payout').notNull(),
  plannedPickupAt: instant('planned_pickup_at'),
  plannedDropoffAt: instant('planned_dropoff_at'),
}, (t) => [uniqueIndex('shipment_legs_position_unique').on(t.shipmentId, t.position), index('shipment_legs_commuter_idx').on(t.commuterId, t.status)]);

export const shipmentEvents = pgTable('shipment_events', {
  id: id(),
  shipmentId: text('shipment_id').notNull().references(() => shipments.id, { onDelete: 'cascade' }),
  companyId: text('company_id').notNull().references(() => companies.id),
  fromState: text('from_state', { enum: shipmentStates }),
  toState: text('to_state', { enum: shipmentStates }).notNull(),
  actorKind: text('actor_kind', { enum: ['user', 'api_key', 'recipient', 'system'] }).notNull(),
  actorId: text('actor_id'),
  data: jsonb('data').$type<Record<string, unknown>>().notNull().default({}),
  at: createdAt(),
}, (t) => [index('shipment_events_shipment_idx').on(t.shipmentId, t.at)]);

export const seals = pgTable('seals', {
  id: id(),
  number: text('number').notNull().unique(),
  companyId: text('company_id').notNull().references(() => companies.id),
  shipmentId: text('shipment_id').references(() => shipments.id),
  photoKey: text('photo_key'),
  status: text('status', { enum: ['issued', 'applied', 'opened', 'broken', 'void'] }).notNull().default('issued'),
  appliedAt: instant('applied_at'),
  createdAt: createdAt(),
}, (t) => [
  // One live seal per parcel.
  uniqueIndex('seals_live_unique').on(t.shipmentId).where(sql`${t.status} = 'applied'`),
  index('seals_company_idx').on(t.companyId),
]);

const party = ['company', 'commuter', 'point', 'recipient', 'carrier'] as const;
export const custodyRecords = pgTable('custody_records', {
  id: id(),
  shipmentId: text('shipment_id').notNull().references(() => shipments.id, { onDelete: 'cascade' }),
  companyId: text('company_id').notNull().references(() => companies.id),
  legId: text('leg_id').references(() => shipmentLegs.id),
  /** Position in the chain; unique, so two receivers can never both hold the parcel. */
  position: integer('position').notNull(),
  fromKind: text('from_kind', { enum: party }).notNull(),
  fromId: text('from_id').notNull(),
  toKind: text('to_kind', { enum: party }).notNull(),
  toId: text('to_id').notNull(),
  sealNumber: text('seal_number').notNull(),
  clientKey: text('client_key').notNull(),
  pointId: text('point_id').references(() => points.id),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  photoKey: text('photo_key'),
  occurredAt: instant('occurred_at').notNull(),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('custody_position_unique').on(t.shipmentId, t.position), uniqueIndex('custody_client_key_unique').on(t.shipmentId, t.clientKey)]);

export const matchOffers = pgTable('match_offers', {
  id: id(),
  legId: text('leg_id').notNull().references(() => shipmentLegs.id, { onDelete: 'cascade' }),
  shipmentId: text('shipment_id').notNull().references(() => shipments.id, { onDelete: 'cascade' }),
  commuterId: text('commuter_id').notNull().references(() => commuters.id, { onDelete: 'cascade' }),
  tripInstanceId: text('trip_instance_id').references(() => tripInstances.id),
  status: text('status', { enum: ['open', 'accepted', 'refused', 'expired', 'taken'] }).notNull().default('open'),
  scoreBp: integer('score_bp').notNull(),
  addedMinutes: integer('added_minutes').notNull(),
  payout: minor('payout').notNull(),
  reasons: jsonb('reasons').$type<import('@/engines/matching').Reason[]>().notNull(),
  pickupAt: instant('pickup_at').notNull(),
  dropoffAt: instant('dropoff_at').notNull(),
  expiresAt: instant('expires_at').notNull(),
  createdAt: createdAt(),
  answeredAt: instant('answered_at'),
}, (t) => [
  uniqueIndex('match_offers_unique').on(t.legId, t.commuterId, t.tripInstanceId),
  // The database itself refuses a second winner.
  uniqueIndex('match_offers_winner_unique').on(t.legId).where(sql`${t.status} = 'accepted'`),
  index('match_offers_commuter_idx').on(t.commuterId, t.status),
]);

export const ratings = pgTable('ratings', {
  id: id(),
  shipmentId: text('shipment_id').notNull().references(() => shipments.id, { onDelete: 'cascade' }),
  fromKind: text('from_kind', { enum: party }).notNull(),
  fromId: text('from_id').notNull(),
  toKind: text('to_kind', { enum: party }).notNull(),
  toId: text('to_id').notNull(),
  stars: integer('stars').notNull(),
  comment: text('comment'),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('ratings_unique').on(t.shipmentId, t.fromKind, t.toKind, t.toId)]);

export const incidents = pgTable('incidents', {
  id: id(),
  shipmentId: text('shipment_id').references(() => shipments.id),
  companyId: text('company_id').references(() => companies.id),
  reportedBy: text('reported_by').references(() => users.id),
  /** The phone's own key for this report, so sending it again finds the same record. */
  clientKey: text('client_key'),
  kind: text('kind', { enum: ['unsafe_contents', 'seal_broken', 'lost', 'damaged', 'personal_safety', 'no_show', 'risk_flag', 'other'] }).notNull(),
  severity: text('severity', { enum: ['low', 'medium', 'high'] }).notNull().default('medium'),
  details: text('details'),
  signals: jsonb('signals').$type<unknown[]>().notNull().default([]),
  status: text('status', { enum: ['open', 'investigating', 'resolved'] }).notNull().default('open'),
  resolution: text('resolution'),
  createdAt: createdAt(),
  resolvedAt: instant('resolved_at'),
}, (t) => [uniqueIndex('incidents_client_key_unique').on(t.shipmentId, t.clientKey), index('incidents_status_idx').on(t.status, t.createdAt), index('incidents_shipment_idx').on(t.shipmentId)]);

export const claims = pgTable('claims', {
  id: id(),
  shipmentId: text('shipment_id').notNull().references(() => shipments.id),
  companyId: text('company_id').notNull().references(() => companies.id),
  amount: minor('amount').notNull(),
  approvedAmount: minor('approved_amount'),
  currency: currency(),
  reason: text('reason').notNull(),
  status: text('status', { enum: ['open', 'approved', 'declined', 'paid'] }).notNull().default('open'),
  createdAt: createdAt(),
  decidedAt: instant('decided_at'),
}, (t) => [index('claims_company_idx').on(t.companyId, t.status)]);

export const disputes = pgTable('disputes', {
  id: id(),
  shipmentId: text('shipment_id').notNull().references(() => shipments.id),
  openedByKind: text('opened_by_kind', { enum: party }).notNull(),
  openedById: text('opened_by_id').notNull(),
  subject: text('subject').notNull(),
  status: text('status', { enum: ['open', 'answered', 'closed'] }).notNull().default('open'),
  outcome: text('outcome'),
  createdAt: createdAt(),
}, (t) => [index('disputes_status_idx').on(t.status)]);
