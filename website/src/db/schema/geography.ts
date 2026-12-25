import { boolean, doublePrecision, index, integer, jsonb, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';
import { createdAt, currency, id, minor, updatedAt } from './_shared';
import { users } from './people';

export const countries = pgTable('countries', {
  code: text('code').primaryKey(),
  nameAr: text('name_ar').notNull(),
  nameEn: text('name_en').notNull(),
  currency: currency(),
  timeZone: text('time_zone').notNull(),
  dialCode: text('dial_code').notNull(),
  transportModes: jsonb('transport_modes').$type<string[]>().notNull(),
  identityDocuments: jsonb('identity_documents').$type<string[]>().notNull(),
  rules: jsonb('rules').$type<Record<string, unknown>>().notNull().default({}),
  live: boolean('live').notNull().default(false),
});

export const cities = pgTable('cities', {
  id: id(),
  countryCode: text('country_code').notNull().references(() => countries.code),
  slug: text('slug').notNull().unique(),
  nameAr: text('name_ar').notNull(),
  nameEn: text('name_en').notNull(),
  live: boolean('live').notNull().default(false),
});

export const areas = pgTable('areas', {
  id: id(),
  cityId: text('city_id').notNull().references(() => cities.id),
  slug: text('slug').notNull().unique(),
  nameAr: text('name_ar').notNull(),
  nameEn: text('name_en').notNull(),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  live: boolean('live').notNull().default(false),
}, (t) => [index('areas_city_idx').on(t.cityId)]);

export const lines = pgTable('lines', {
  id: id(),
  slug: text('slug').notNull().unique(),
  nameAr: text('name_ar').notNull(),
  nameEn: text('name_en').notNull(),
  mode: text('mode', { enum: ['metro', 'train', 'bus', 'microbus', 'monorail', 'tram', 'mixed'] }).notNull(),
  color: text('color', { enum: ['aubergine', 'mango', 'sky', 'pistachio'] }).notNull(),
  /** Only lines with real, distinct content are indexed by search engines. */
  published: boolean('published').notNull().default(false),
  content: jsonb('content').$type<{ ar: string; en: string } | null>(),
  updatedAt: updatedAt(),
});

export const points = pgTable('points', {
  id: id(),
  areaId: text('area_id').notNull().references(() => areas.id),
  kind: text('kind', { enum: ['meeting', 'partner_shop'] }).notNull(),
  nameAr: text('name_ar').notNull(),
  nameEn: text('name_en').notNull(),
  directionsAr: text('directions_ar'),
  directionsEn: text('directions_en'),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  /** Minutes of the day in the city's own zone. */
  opensMin: integer('opens_min').notNull().default(480),
  closesMin: integer('closes_min').notNull().default(1320),
  active: boolean('active').notNull().default(true),
  isDemo: boolean('is_demo').notNull().default(false),
}, (t) => [index('points_area_idx').on(t.areaId)]);

export const lineStops = pgTable('line_stops', {
  lineId: text('line_id').notNull().references(() => lines.id, { onDelete: 'cascade' }),
  pointId: text('point_id').notNull().references(() => points.id),
  position: integer('position').notNull(),
  minutesFromStart: integer('minutes_from_start').notNull(),
}, (t) => [primaryKey({ columns: [t.lineId, t.position] }), index('line_stops_point_idx').on(t.pointId)]);

export const partnerShops = pgTable('partner_shops', {
  id: id(),
  pointId: text('point_id').notNull().unique().references(() => points.id),
  operatorUserId: text('operator_user_id').notNull().references(() => users.id),
  shelfCapacity: integer('shelf_capacity').notNull().default(20),
  status: text('status', { enum: ['applied', 'active', 'paused'] }).notNull().default('applied'),
  createdAt: createdAt(),
});

export const pricingRules = pgTable('pricing_rules', {
  id: id(),
  countryCode: text('country_code').notNull().references(() => countries.code),
  name: text('name').notNull(),
  currency: currency(),
  config: jsonb('config').$type<import('@/engines/pricing').PricingRule>().notNull(),
  active: boolean('active').notNull().default(false),
  createdBy: text('created_by').references(() => users.id),
  createdAt: createdAt(),
});

export const plans = pgTable('plans', {
  id: id(),
  slug: text('slug').notNull().unique(),
  nameAr: text('name_ar').notNull(),
  nameEn: text('name_en').notNull(),
  audience: text('audience', { enum: ['brand', 'carrier'] }).notNull(),
  monthlyPrice: minor('monthly_price').notNull(),
  currency: currency(),
  discountBp: integer('discount_bp').notNull().default(0),
  features: jsonb('features').$type<string[]>().notNull(),
  active: boolean('active').notNull().default(true),
});
