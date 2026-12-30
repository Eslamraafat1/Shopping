import { boolean, index, integer, jsonb, pgTable, primaryKey, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { createdAt, id, instant, updatedAt } from './_shared';
import type { SiteLive } from '../../lib/site-live';
import { users } from './people';
import { shipments } from './shipments';

export const conversations = pgTable('conversations', {
  id: id(),
  kind: text('kind', { enum: ['shipment', 'support'] }).notNull(),
  shipmentId: text('shipment_id').references(() => shipments.id),
  subject: text('subject'),
  status: text('status', { enum: ['open', 'closed'] }).notNull().default('open'),
  createdAt: createdAt(),
}, (t) => [index('conversations_shipment_idx').on(t.shipmentId)]);

export const conversationMembers = pgTable('conversation_members', {
  conversationId: text('conversation_id').notNull().references(() => conversations.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  readAt: instant('read_at'),
}, (t) => [primaryKey({ columns: [t.conversationId, t.userId] }), index('conversation_members_user_idx').on(t.userId)]);

export const messages = pgTable('messages', {
  id: id(),
  conversationId: text('conversation_id').notNull().references(() => conversations.id, { onDelete: 'cascade' }),
  senderId: text('sender_id').references(() => users.id, { onDelete: 'set null' }),
  body: text('body').notNull(),
  createdAt: createdAt(),
}, (t) => [index('messages_conversation_idx').on(t.conversationId, t.createdAt)]);

export const notifications = pgTable('notifications', {
  id: id(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  kind: text('kind').notNull(),
  data: jsonb('data').$type<Record<string, string | number>>().notNull().default({}),
  readAt: instant('read_at'),
  /** Null while held back by quiet hours or the daily limit. */
  pushedAt: instant('pushed_at'),
  createdAt: createdAt(),
}, (t) => [index('notifications_user_idx').on(t.userId, t.createdAt)]);

/** Quiet hours and the daily limit belong to a person, whatever they do here. No row means the defaults. */
export const notificationPreferences = pgTable('notification_preferences', {
  userId: text('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  quietStartMin: integer('quiet_start_min').notNull().default(1320),
  quietEndMin: integer('quiet_end_min').notNull().default(480),
  dailyNotificationLimit: integer('daily_notification_limit').notNull().default(6),
  updatedAt: updatedAt(),
});

export const pushTokens = pgTable('push_tokens', {
  id: id(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  token: text('token').notNull().unique(),
  platform: text('platform', { enum: ['ios', 'android', 'web'] }).notNull(),
  createdAt: createdAt(),
}, (t) => [index('push_tokens_user_idx').on(t.userId)]);

export const leads = pgTable('leads', {
  id: id(),
  kind: text('kind', { enum: ['contact', 'newsletter', 'enterprise', 'carrier', 'point'] }).notNull(),
  name: text('name'),
  email: text('email'),
  phone: text('phone'),
  message: text('message'),
  locale: text('locale').notNull(),
  status: text('status', { enum: ['new', 'contacted', 'closed'] }).notNull().default('new'),
  createdAt: createdAt(),
}, (t) => [index('leads_status_idx').on(t.status, t.createdAt)]);

/** Drafts from the public tools (a trip, a brand) that sign-up turns into real records. */
export const drafts = pgTable('drafts', {
  id: id(),
  kind: text('kind', { enum: ['trip', 'brand'] }).notNull(),
  tokenHash: text('token_hash').notNull().unique(),
  data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  claimedBy: text('claimed_by').references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: instant('expires_at').notNull(),
  createdAt: createdAt(),
});

export const testimonials = pgTable('testimonials', {
  id: id(),
  name: text('name').notNull(),
  role: text('role').notNull(),
  quoteAr: text('quote_ar'),
  quoteEn: text('quote_en'),
  /** Written permission must be recorded before a testimonial can be shown. */
  consentNote: text('consent_note'),
  published: boolean('published').notNull().default(false),
  createdAt: createdAt(),
});

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').$type<unknown>().notNull(),
  updatedBy: text('updated_by').references(() => users.id),
  updatedAt: updatedAt(),
});

export const auditLogs = pgTable('audit_logs', {
  id: id(),
  actorId: text('actor_id'),
  action: text('action').notNull(),
  targetKind: text('target_kind').notNull(),
  targetId: text('target_id'),
  data: jsonb('data').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: createdAt(),
}, (t) => [index('audit_logs_time_idx').on(t.createdAt), index('audit_logs_target_idx').on(t.targetKind, t.targetId)]);

export const idempotencyKeys = pgTable('idempotency_keys', {
  scope: text('scope').notNull(),
  key: text('key').notNull(),
  requestHash: text('request_hash').notNull(),
  status: integer('status'),
  response: jsonb('response').$type<unknown>(),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.scope, t.key] })]);

export const rateLimits = pgTable('rate_limits', {
  key: text('key').primaryKey(),
  count: integer('count').notNull(),
  resetsAt: instant('resets_at').notNull(),
});

export const jobRuns = pgTable('job_runs', {
  id: id(),
  job: text('job').notNull(),
  slot: text('slot').notNull(),
  finishedAt: instant('finished_at'),
  error: text('error'),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('job_runs_slot_unique').on(t.job, t.slot)]);

/** Every time the owner publishes the website, whole. The newest row is live; any older one can be put back. */
export const siteVersions = pgTable('site_versions', {
  id: id(),
  value: jsonb('value').$type<SiteLive>().notNull(),
  createdBy: text('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
}, (t) => [index('site_versions_time_idx').on(t.createdAt)]);

/** Pictures the owner put on the website. They are small (one WebP each) and public, so they live beside the text and need no file storage. */
export const siteImages = pgTable('site_images', {
  id: id(),
  data: text('data').notNull(),
  width: integer('width').notNull(),
  height: integer('height').notNull(),
  clear: boolean('clear').notNull().default(false),
  createdAt: createdAt(),
});

/** Journal articles written from the control room. One with the address of a built-in article takes its place. */
export const siteArticles = pgTable('site_articles', {
  slug: text('slug').primaryKey(),
  topic: text('topic', { enum: ['commuter', 'brand', 'carrier', 'everyone'] }).notNull(),
  titleAr: text('title_ar').notNull(),
  titleEn: text('title_en').notNull(),
  answerAr: text('answer_ar').notNull(),
  answerEn: text('answer_en').notNull(),
  bodyAr: text('body_ar').notNull(),
  bodyEn: text('body_en').notNull(),
  imageId: text('image_id').references(() => siteImages.id, { onDelete: 'set null' }),
  published: boolean('published').notNull().default(false),
  publishedAt: instant('published_at'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});
