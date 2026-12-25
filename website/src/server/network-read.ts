import { and, asc, eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { areas, lines, lineStops, partnerShops, points } from '@/db/schema';

const modeAr = { metro: 'مترو', train: 'قطر', bus: 'أتوبيس', microbus: 'ميكروباص', monorail: 'مونوريل', tram: 'ترام', mixed: 'مواصلات' } as const, modeEn = { metro: 'Metro', train: 'Train', bus: 'Bus', microbus: 'Microbus', monorail: 'Monorail', tram: 'Tram', mixed: 'Mixed' } as const;
export const modeName = (m: keyof typeof modeAr, l: 'ar' | 'en'): string => (l === 'ar' ? modeAr : modeEn)[m];
/** Lines with the areas they pass, for the public pages. Call it only while answering a request, never during the build. */
export async function publicLines() {
  const db = await getDb();
  const [all, stops] = await Promise.all([db.select().from(lines).orderBy(asc(lines.slug)), db.select({ lineId: lineStops.lineId, minute: lineStops.minutesFromStart, pointId: points.id, areaId: areas.id, ar: areas.nameAr, en: areas.nameEn, lat: points.lat, lng: points.lng, opens: points.opensMin, closes: points.closesMin, demo: points.isDemo, active: points.active }).from(lineStops).innerJoin(points, eq(points.id, lineStops.pointId)).innerJoin(areas, eq(areas.id, points.areaId)).orderBy(asc(lineStops.lineId), asc(lineStops.position))]);
  const shops = await db.select({ areaId: points.areaId, ar: points.nameAr, en: points.nameEn }).from(points).innerJoin(partnerShops, eq(partnerShops.pointId, points.id)).where(and(eq(points.active, true), eq(partnerShops.status, 'active')));
  return all.map((x) => ({ ...x, stops: stops.filter((s) => s.lineId === x.id).map((s) => ({ ...s, shops: shops.filter((p) => p.areaId === s.areaId) })) }));
}
export type PublicLine = Awaited<ReturnType<typeof publicLines>>[number];
