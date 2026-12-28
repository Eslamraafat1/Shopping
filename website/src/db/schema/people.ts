import { sql } from 'drizzle-orm';
import { boolean, index, integer, jsonb, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { createdAt, id, instant, updatedAt } from './_shared';

export const roles = ['commuter', 'company_owner', 'company_staff', 'carrier_manager', 'point_operator', 'support', 'finance', 'admin'] as const;
export type Role = (typeof roles)[number];

export const users = pgTable('users', {
  id: id(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  phoneNumber: text('phone_number').unique(),
  phoneNumberVerified: boolean('phone_number_verified').notNull().default(false),
  /** Staff role only. Commuter, company, carrier and point access come from membership rows. */
  staffRole: text('staff_role', { enum: ['support', 'finance', 'admin'] }),
  locale: text('locale', { enum: ['ar', 'en'] }).notNull().default('ar'),
  country: text('country').notNull().default('EG'),
  suspendedAt: instant('suspended_at'),
  deletedAt: instant('deleted_at'),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const sessions = pgTable('sessions', {
  id: id(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  token: text('token').notNull().unique(),
  expiresAt: instant('expires_at').notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('sessions_user_idx').on(t.userId)]);

export const accounts = pgTable('accounts', {
  id: id(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: instant('access_token_expires_at'),
  refreshTokenExpiresAt: instant('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('accounts_user_idx').on(t.userId)]);

export const verifications = pgTable('verifications', {
  id: id(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: instant('expires_at').notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('verifications_identifier_idx').on(t.identifier)]);

/** One live code per phone and purpose. Only a keyed hash is stored. */
export const otpCodes = pgTable('otp_codes', {
  key: text('key').primaryKey(),
  codeHash: text('code_hash').notNull(),
  attempts: integer('attempts').notNull().default(0),
  expiresAt: instant('expires_at').notNull(),
});

export const commuters = pgTable('commuters', {
  id: id(),
  userId: text('user_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  firstName: text('first_name').notNull(),
  birthDate: text('birth_date'),
  homeAreaId: text('home_area_id'),
  status: text('status', { enum: ['applied', 'in_review', 'verified', 'rejected', 'suspended'] }).notNull().default('applied'),
  verifiedAt: instant('verified_at'),
  /** Set only by the person themself; shown to a company while they carry its parcel. */
  photoKey: text('photo_key'),
  publicPointsOnly: boolean('public_points_only').notNull().default(true),
  /** Reliability in basis points, recomputed by a job. */
  reliabilityBp: integer('reliability_bp').notNull().default(8000),
  lastAcceptedAt: instant('last_accepted_at'),
  payoutMethod: jsonb('payout_method').$type<{ kind: 'wallet' | 'bank' | 'cash_point'; masked: string } | null>(),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('commuters_status_idx').on(t.status)]);

export const identityDocuments = pgTable('identity_documents', {
  id: id(),
  commuterId: text('commuter_id').notNull().references(() => commuters.id, { onDelete: 'cascade' }),
  kind: text('kind', { enum: ['national_id_front', 'national_id_back', 'passport', 'selfie', 'student_card'] }).notNull(),
  /** Key of the encrypted object in private storage; the content never sits in the database. */
  storageKey: text('storage_key').notNull(),
  contentHash: text('content_hash').notNull(),
  status: text('status', { enum: ['pending', 'accepted', 'rejected'] }).notNull().default('pending'),
  note: text('note'),
  reviewedBy: text('reviewed_by').references(() => users.id),
  reviewedAt: instant('reviewed_at'),
  deleteAfter: instant('delete_after').notNull(),
  createdAt: createdAt(),
}, (t) => [index('identity_documents_commuter_idx').on(t.commuterId), index('identity_documents_delete_idx').on(t.deleteAfter)]);

export const trustLevels = pgTable('trust_levels', {
  level: integer('level').primaryKey(),
  minScore: integer('min_score').notNull(),
  maxParcelValue: integer('max_parcel_value').notNull(),
  maxParcels: integer('max_parcels').notNull(),
  maxCashHeld: integer('max_cash_held').notNull(),
  updatedAt: updatedAt(),
});

export const trustEvents = pgTable('trust_events', {
  id: id(),
  commuterId: text('commuter_id').notNull().references(() => commuters.id, { onDelete: 'cascade' }),
  reason: text('reason').notNull(),
  shipmentId: text('shipment_id'),
  reversed: boolean('reversed').notNull().default(false),
  appealText: text('appeal_text'),
  appealStatus: text('appeal_status', { enum: ['open', 'accepted', 'declined'] }),
  createdAt: createdAt(),
}, (t) => [
  index('trust_events_commuter_idx').on(t.commuterId, t.createdAt),
  // A job or a retry can never count the same thing twice against one person.
  uniqueIndex('trust_events_once_unique').on(t.commuterId, t.shipmentId, t.reason).where(sql`${t.reason} in ('cash_settled_on_time', 'cash_overdue', 'no_show_after_accept', 'seal_broken_at_fault', 'parcel_lost_at_fault')`),
]);

export const blocks = pgTable('blocks', {
  id: id(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  blockedKind: text('blocked_kind', { enum: ['user', 'company'] }).notNull(),
  blockedId: text('blocked_id').notNull(),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('blocks_unique').on(t.userId, t.blockedKind, t.blockedId)]);

export const liveShares = pgTable('live_shares', {
  id: id(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  shipmentId: text('shipment_id'),
  expiresAt: instant('expires_at').notNull(),
  revokedAt: instant('revoked_at'),
  createdAt: createdAt(),
});
