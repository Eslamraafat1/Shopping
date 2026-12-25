import { and, asc, eq, gt, inArray, lt } from 'drizzle-orm';
import type { Database, Tx } from '@/db/client';
import { areas, cities, countries, lineStops, points, tripInstances, tripSchedules, trips } from '@/db/schema';
import { walkMinutes } from '@/engines/geo';
import { addDays, fromWall, MINUTE, toWall } from '@/engines/time';

type Db = Database | Tx;
type Point = typeof points.$inferSelect;
/** Door-to-door speed when a trip is not on a known line: about 20 km an hour. */
const RIDE_VS_WALK = 4.5;

/** Ordered stops with minutes from departure, along the line when both ends are on it. */
async function route(db: Db, trip: typeof trips.$inferSelect): Promise<{ point: Point; minute: number }[]> {
  if (trip.lineId) {
    const stops = await db.select({ point: points, minute: lineStops.minutesFromStart }).from(lineStops)
      .innerJoin(points, eq(points.id, lineStops.pointId)).where(eq(lineStops.lineId, trip.lineId)).orderBy(asc(lineStops.position));
    const a = stops.findIndex((s) => s.point.id === trip.fromPointId), b = stops.findIndex((s) => s.point.id === trip.toPointId);
    if (a >= 0 && b >= 0 && a !== b) {
      const part = a < b ? stops.slice(a, b + 1) : stops.slice(b, a + 1).reverse();
      const start = part[0]!.minute;
      return part.map((s) => ({ point: s.point, minute: Math.abs(s.minute - start) }));
    }
  }
  const ends = await db.select().from(points).where(inArray(points.id, [trip.fromPointId, trip.toPointId]));
  const from = ends.find((p) => p.id === trip.fromPointId), to = ends.find((p) => p.id === trip.toPointId);
  if (!from || !to) return [];
  return [{ point: from, minute: 0 }, { point: to, minute: Math.max(5, Math.round(walkMinutes(from, to) / RIDE_VS_WALK)) }];
}

/** Creates the dated trips for the coming days. Safe to run any number of times. */
export async function planTripInstances(db: Db, now: number, options: { tripId?: string; days?: number } = {}): Promise<number> {
  const rows = await db.select({ trip: trips, timeZone: countries.timeZone }).from(trips)
    .innerJoin(areas, eq(areas.id, trips.fromAreaId)).innerJoin(cities, eq(cities.id, areas.cityId)).innerJoin(countries, eq(countries.code, cities.countryCode))
    .where(and(eq(trips.status, 'active'), options.tripId ? eq(trips.id, options.tripId) : undefined));
  if (rows.length === 0) return 0;
  const schedules = await db.select().from(tripSchedules).where(inArray(tripSchedules.tripId, rows.map((r) => r.trip.id)));
  const values: (typeof tripInstances.$inferInsert)[] = [];
  for (const { trip, timeZone } of rows) {
    const mine = schedules.filter((s) => s.tripId === trip.id);
    if (mine.length === 0) continue;
    const stops = await route(db, trip);
    if (stops.length < 2) continue;
    const today = toWall(now, timeZone).date;
    for (let d = 0; d < (options.days ?? 7); d++) {
      const date = addDays(today, d);
      const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
      for (const s of mine.filter((x) => x.weekday === weekday)) {
        const start = fromWall(date, s.departsAt, timeZone);
        if (start <= now) continue;
        values.push({
          tripId: trip.id, commuterId: trip.commuterId, date, departsAt: new Date(start),
          arrivesAt: new Date(start + stops.at(-1)!.minute * MINUTE),
          stops: stops.map((x) => ({ pointId: x.point.id, lat: x.point.lat, lng: x.point.lng, at: start + x.minute * MINUTE })),
        });
      }
    }
  }
  if (values.length === 0) return 0;
  return (await db.insert(tripInstances).values(values).onConflictDoNothing().returning({ id: tripInstances.id })).length;
}

export const upcomingInstances = (db: Db, from: number, to: number) =>
  db.select({ instance: tripInstances, trip: trips }).from(tripInstances).innerJoin(trips, eq(trips.id, tripInstances.tripId))
    .where(and(eq(trips.status, 'active'), inArray(tripInstances.status, ['planned', 'started']),
      gt(tripInstances.arrivesAt, new Date(from)), lt(tripInstances.departsAt, new Date(to))));
