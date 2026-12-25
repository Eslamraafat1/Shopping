import { z } from 'zod';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { lineStops, matchOffers, points, shipmentLegs, tripInstances, tripSchedules, trips } from '@/db/schema';
import { tripSchema } from '@/contract/trips';
import { requireCommuter } from '../actor';
import { AppError } from '../errors';
import { planTripInstances } from '../trips';
import { endpoint, idParams } from './kit';

export const commuterApi = [
  endpoint({ method: 'GET', path: '/trips', tag: 'Trips', summary: 'My regular trips', access: 'user', handler: async (c) => {
    const id = requireCommuter(c.actor);
    const rows = await c.db.select().from(trips).where(eq(trips.commuterId, id)).orderBy(asc(trips.createdAt));
    const times = rows.length ? await c.db.select().from(tripSchedules).where(inArray(tripSchedules.tripId, rows.map((r) => r.id))) : [];
    return { items: rows.map((r) => ({ ...r, schedule: times.filter((t) => t.tripId === r.id).map(({ weekday, departsAt }) => ({ weekday, departsAt })) })) };
  } }),
  endpoint({ method: 'POST', path: '/trips', tag: 'Trips', summary: 'Add a regular trip', access: 'user', idempotent: true, body: tripSchema, handler: async (c, i) => {
    const commuterId = requireCommuter(c.actor);
    const ends = await c.db.select().from(points).where(and(inArray(points.id, [i.body.fromPointId, i.body.toPointId]), eq(points.active, true)));
    const from = ends.find((p) => p.id === i.body.fromPointId), to = ends.find((p) => p.id === i.body.toPointId);
    if (!from || !to) throw new AppError('invalid', { field: from ? 'toPointId' : 'fromPointId' });
    const ids = await c.db.transaction(async (tx) => {
      const made: string[] = [];
      // Following a known line gives real stop times, so more parcels fit.
      const stops = await tx.select().from(lineStops).where(inArray(lineStops.pointId, [from.id, to.id]));
      const lineId = i.body.lineId ?? stops.find((a) => a.pointId === from.id && stops.some((b) => b.pointId === to.id && b.lineId === a.lineId))?.lineId ?? null;
      for (const [a, b, time] of [[from, to, i.body.departsAt], [to, from, i.body.returnsAt]] as const) {
        if (!time) continue;
        const [t] = await tx.insert(trips).values({ commuterId, label: i.body.label ?? null, lineId, fromAreaId: a.areaId, toAreaId: b.areaId, fromPointId: a.id, toPointId: b.id,
          transportMode: i.body.transportMode, detourLimitMin: i.body.detourLimitMin, freeUnits: i.body.freeUnits, maxWeightG: i.body.maxWeightG }).returning({ id: trips.id });
        await tx.insert(tripSchedules).values([...new Set(i.body.days)].map((weekday) => ({ tripId: t!.id, weekday, departsAt: time })));
        await planTripInstances(tx, c.now, { tripId: t!.id });
        made.push(t!.id);
      }
      return made;
    });
    return { ids };
  } }),
  endpoint({ method: 'PATCH', path: '/trips/{id}', tag: 'Trips', summary: 'Pause or resume a trip at once', access: 'user', params: idParams, body: z.object({ status: z.enum(['active', 'paused']) }), handler: async (c, i) => {
    const commuterId = requireCommuter(c.actor);
    const [t] = await c.db.update(trips).set({ status: i.body.status }).where(and(eq(trips.id, i.params.id), eq(trips.commuterId, commuterId))).returning();
    if (!t) throw new AppError('not_found');
    if (t.status === 'active') await planTripInstances(c.db, c.now, { tripId: t.id });
    return t;
  } }),
  endpoint({ method: 'DELETE', path: '/trips/{id}', tag: 'Trips', summary: 'Delete a trip and its dates', access: 'user', params: idParams, handler: async (c, i) => {
    const commuterId = requireCommuter(c.actor);
    await c.db.transaction(async (tx) => {
      const [t] = await tx.select({ id: trips.id }).from(trips).where(and(eq(trips.id, i.params.id), eq(trips.commuterId, commuterId))).for('update');
      if (!t) throw new AppError('not_found');
      const mine = tx.select({ id: tripInstances.id }).from(tripInstances).where(eq(tripInstances.tripId, t.id));
      const [busy] = await tx.select({ id: shipmentLegs.id }).from(shipmentLegs).where(and(inArray(shipmentLegs.tripInstanceId, mine), inArray(shipmentLegs.status, ['accepted', 'carrying']))).limit(1);
      if (busy) throw new AppError('conflict', { reason: 'parcel_on_trip' });
      // The trail of where someone travelled goes with the trip.
      await tx.update(shipmentLegs).set({ tripInstanceId: null }).where(inArray(shipmentLegs.tripInstanceId, mine));
      await tx.delete(matchOffers).where(and(inArray(matchOffers.tripInstanceId, mine), eq(matchOffers.status, 'open')));
      await tx.update(matchOffers).set({ tripInstanceId: null }).where(inArray(matchOffers.tripInstanceId, mine));
      await tx.delete(trips).where(eq(trips.id, t.id));
    });
    return { ok: true };
  } }),
];
