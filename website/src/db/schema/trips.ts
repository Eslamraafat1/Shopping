import { boolean, index, integer, jsonb, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { workModes } from '@/engines/parcel';
import { createdAt, id, instant, updatedAt } from './_shared';
import { areas, lines, points } from './geography';
import { commuters } from './people';

/** A regular trip reveals someone's life. Only its owner and the matcher read these tables. */
export const trips = pgTable('trips', {
  id: id(),
  commuterId: text('commuter_id').notNull().references(() => commuters.id, { onDelete: 'cascade' }),
  label: text('label'),
  lineId: text('line_id').references(() => lines.id),
  fromAreaId: text('from_area_id').notNull().references(() => areas.id),
  toAreaId: text('to_area_id').notNull().references(() => areas.id),
  fromPointId: text('from_point_id').notNull().references(() => points.id),
  toPointId: text('to_point_id').notNull().references(() => points.id),
  transportMode: text('transport_mode').notNull(),
  detourLimitMin: integer('detour_limit_min').notNull().default(10),
  freeUnits: integer('free_units').notNull().default(3),
  maxWeightG: integer('max_weight_g').notNull().default(3000),
  status: text('status', { enum: ['active', 'paused'] }).notNull().default('active'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('trips_commuter_idx').on(t.commuterId), index('trips_status_idx').on(t.status)]);

export const tripSchedules = pgTable('trip_schedules', {
  id: id(),
  tripId: text('trip_id').notNull().references(() => trips.id, { onDelete: 'cascade' }),
  weekday: integer('weekday').notNull(),
  /** Wall-clock HH:MM in the trip's city, so 08:00 stays 08:00 through daylight saving. */
  departsAt: text('departs_at').notNull(),
}, (t) => [uniqueIndex('trip_schedules_unique').on(t.tripId, t.weekday, t.departsAt)]);

export const tripInstances = pgTable('trip_instances', {
  id: id(),
  tripId: text('trip_id').notNull().references(() => trips.id, { onDelete: 'cascade' }),
  commuterId: text('commuter_id').notNull().references(() => commuters.id, { onDelete: 'cascade' }),
  date: text('date').notNull(),
  departsAt: instant('departs_at').notNull(),
  arrivesAt: instant('arrives_at').notNull(),
  stops: jsonb('stops').$type<{ pointId: string; at: number; lat: number; lng: number }[]>().notNull(),
  usedUnits: integer('used_units').notNull().default(0),
  status: text('status', { enum: ['planned', 'started', 'done', 'skipped'] }).notNull().default('planned'),
}, (t) => [uniqueIndex('trip_instances_unique').on(t.tripId, t.departsAt), index('trip_instances_time_idx').on(t.status, t.departsAt), index('trip_instances_commuter_idx').on(t.commuterId)]);

export const availability = pgTable('availability', {
  id: id(),
  commuterId: text('commuter_id').notNull().references(() => commuters.id, { onDelete: 'cascade' }),
  mode: text('mode', { enum: workModes }).notNull(),
  days: jsonb('days').$type<number[]>().notNull(),
  startMin: integer('start_min').notNull(),
  endMin: integer('end_min').notNull(),
  maxParcels: integer('max_parcels').notNull().default(2),
  areaIds: jsonb('area_ids').$type<string[]>().notNull().default([]),
}, (t) => [index('availability_commuter_idx').on(t.commuterId)]);

export const workPreferences = pgTable('work_preferences', {
  commuterId: text('commuter_id').primaryKey().references(() => commuters.id, { onDelete: 'cascade' }),
  daysOff: jsonb('days_off').$type<string[]>().notNull().default([]),
  paused: boolean('paused').notNull().default(false),
  onDemandUntil: instant('on_demand_until'),
  /** The nearest public point, never an exact position. */
  onDemandPointId: text('on_demand_point_id').references(() => points.id),
  quietStartMin: integer('quiet_start_min').notNull().default(1320),
  quietEndMin: integer('quiet_end_min').notNull().default(480),
  dailyNotificationLimit: integer('daily_notification_limit').notNull().default(6),
  updatedAt: updatedAt(),
});
