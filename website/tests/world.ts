import { eq } from 'drizzle-orm';
import type { Database } from '@/db/client';
import { areas, cities, commuters, companies, companyMembers, countries, partnerShops, plans, points, seals, subscriptions, tripSchedules, trips, trustEvents, users } from '@/db/schema';
import type { CreateShipment } from '@/contract/shipments';
import { loadUserActor, type UserActor } from '@/server/actor';
import { planTripInstances } from '@/server/trips';
import { accounts } from '@/engines/ledger';
import { post } from '@/server/ledger';
import { fromWall } from '@/engines/time';

export const at = (time: string, date = '2026-12-27'): number => fromWall(date, time, 'Africa/Cairo');
export const now = at('07:00');
export const iso = (t: number): string => new Date(t).toISOString();

/** One straight street with points p0 to p8, about 2.2 km apart. p4 and p8 are staffed shops. */
export async function buildWorld(db: Database) {
  await db.insert(countries).values({ code: 'EG', nameAr: 'مصر', nameEn: 'Egypt', timeZone: 'Africa/Cairo', dialCode: '20', transportModes: ['metro'], identityDocuments: ['national_id'], live: true });
  await db.insert(cities).values({ id: 'cairo', countryCode: 'EG', slug: 'cairo', nameAr: 'القاهرة', nameEn: 'Cairo' });
  await db.insert(areas).values({ id: 'a', cityId: 'cairo', slug: 'a', nameAr: 'أ', nameEn: 'A', lat: 30, lng: 31 });
  await db.insert(points).values(Array.from({ length: 9 }, (_, n) => ({ id: `p${n}`, areaId: 'a', kind: n === 4 || n === 8 ? 'partner_shop' as const : 'meeting' as const, nameAr: `نقطة ${n}`, nameEn: `Point ${n}`, lat: 30 + n * 0.02, lng: 31 })));
  const user = async (id: string, staffRole: 'admin' | 'finance' | 'support' | null = null) => {
    await db.insert(users).values({ id, name: id, email: `${id}@example.test`, staffRole });
  };
  const company = async (id: string, kind: 'brand' | 'carrier' = 'brand'): Promise<UserActor> => {
    await user(`${id}-owner`);
    await db.insert(companies).values({ id, kind, name: id, slug: id, status: 'verified' });
    await db.insert(companyMembers).values({ companyId: id, userId: `${id}-owner`, role: kind === 'brand' ? 'owner' : 'carrier_manager' });
    await db.insert(seals).values(Array.from({ length: 6 }, (_, n) => ({ number: `${id}-seal-${n}`, companyId: id })));
    return loadUserActor(db, `${id}-owner`);
  };
  const commuter = async (id: string, from: number, to: number, departs: string, weekday = 0): Promise<UserActor> => {
    await user(`${id}-user`);
    await db.insert(commuters).values({ id, userId: `${id}-user`, firstName: id, status: 'verified', reliabilityBp: 9500 });
    // Thirty good deliveries: level 3.
    await db.insert(trustEvents).values(Array.from({ length: 30 }, () => ({ commuterId: id, reason: 'delivered_on_time' })));
    await db.insert(trips).values({ id: `${id}-trip`, commuterId: id, fromAreaId: 'a', toAreaId: 'a', fromPointId: `p${from}`, toPointId: `p${to}`, transportMode: 'metro', detourLimitMin: 15 });
    await db.insert(tripSchedules).values({ tripId: `${id}-trip`, weekday, departsAt: departs });
    await planTripInstances(db, now, { tripId: `${id}-trip` });
    return loadUserActor(db, `${id}-user`);
  };
  /** Money the company paid in, so parcels without cash can be confirmed. */
  const fund = (companyId: string, amount: number): Promise<boolean> => db.transaction((tx) => post(tx, { key: `fund:${companyId}:${amount}`, kind: 'payment_top_up', currency: 'EGP', lines: [{ account: accounts.bank, amount }, { account: accounts.companyPayable(companyId), amount: -amount }] }));
  const subscribe = async (companyId: string, features: string[], renewsAt: Date | null = null): Promise<void> => {
    const id = `plan-${companyId}`;
    await db.insert(plans).values({ id, slug: id, nameAr: id, nameEn: id, audience: 'brand', monthlyPrice: 100, features }).onConflictDoUpdate({ target: plans.id, set: { features } });
    await db.delete(subscriptions).where(eq(subscriptions.companyId, companyId));
    await db.insert(subscriptions).values({ companyId, planId: id, status: 'active', renewsAt });
  };
  const operator = async (pointId: string): Promise<UserActor> => {
    await user(`${pointId}-op`);
    await db.insert(partnerShops).values({ pointId, operatorUserId: `${pointId}-op`, status: 'active' });
    return loadUserActor(db, `${pointId}-op`);
  };
  const staff = async (role: 'admin' | 'finance' | 'support'): Promise<UserActor> => { await user(`${role}-user`, role); return loadUserActor(db, `${role}-user`); };
  return { company, commuter, fund, subscribe, operator, staff };
}
export const parcel = (from: number, to: number, extra: Partial<CreateShipment> = {}): CreateShipment => ({
  category: 'fashion', description: 'Two cotton shirts', size: 'M', weightG: 700, declaredValue: 60_000, cod: 60_000,
  originPointId: `p${from}`, destinationPointId: `p${to}`, recipientFirstName: 'Mona', recipientPhone: '01012345678', deadline: iso(at('21:00')), ...extra });
