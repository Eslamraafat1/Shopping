/** A fresh database for the browser tests: the demo data plus one isolated little line per scenario, so no test can take another's parcel. */
import { existsSync, rmSync } from 'node:fs';
import { eq, inArray } from 'drizzle-orm';
import { openDatabase, type Database } from '../../src/db/client';
import { seedConfiguration, seedDemo } from '../../src/db/seed';
import * as t from '../../src/db/schema';
import { accounts, balanced } from '../../src/engines/ledger';
import { createAuth } from '../../src/server/auth';
import { post } from '../../src/server/ledger';
import { planTripInstances } from '../../src/server/trips';
import { password, worlds } from './worlds';

async function main(): Promise<void> {
  const dir = '.data-e2e';
  process.env.BELMARRA_DATA_DIR = dir;
  if (existsSync(dir)) rmSync(dir, { recursive: true });
  const handle = await openDatabase(undefined, { bulk: true }), db: Database = handle.db;
  await handle.migrate();
  await seedConfiguration(db);
  await seedDemo(db);
  const auth = createAuth(db);
  const user = async (name: string): Promise<string> => (await auth.api.signUpEmail({ body: { email: `${name}@e2e.belmarra.test`, password, name } })).user.id;
  for (const [i, w] of worlds.entries()) {
    const lat = 26 + i * 0.6;
    await db.insert(t.areas).values({ id: w.id, cityId: 'greater-cairo', slug: `e2e-${w.id}`, nameAr: `منطقة ${w.id}`, nameEn: `Area ${w.id}`, lat, lng: 32 });
    await db.insert(t.points).values([0, 1, 2].map((n) => ({ id: `${w.id}-${n}`, areaId: w.id, kind: n === 1 ? 'partner_shop' as const : 'meeting' as const, nameAr: `${w.id} نقطة ${n}`, nameEn: `${w.id} point ${n}`, lat: lat + n * 0.08, lng: 32 })));
    const [sender, shop] = await Promise.all([user(`${w.id}-sender`), user(`${w.id}-shop`)]);
    await db.insert(t.partnerShops).values({ pointId: `${w.id}-1`, operatorUserId: shop, status: 'active' });
    await db.insert(t.companies).values({ id: `co-${w.id}`, kind: w.carrier ? 'carrier' : 'brand', name: `Shop ${w.id}`, slug: `shop-${w.id}`, status: 'verified', industry: 'fashion' });
    await db.insert(t.companyMembers).values({ companyId: `co-${w.id}`, userId: sender, role: w.carrier ? 'carrier_manager' : 'owner' });
    await db.insert(t.companyBranding).values({ companyId: `co-${w.id}`, displayName: `Shop ${w.id}`, color: '#1FA9D6' });
    // A parcel with no cash to collect is paid from the wallet; `ar` and `en` start empty and pay from their own cash.
    if (w.id !== 'ar' && w.id !== 'en') await db.transaction((tx) => post(tx, balanced({ key: `e2e-topup:${w.id}`, kind: 'payment_top_up', currency: 'EGP', lines: [{ account: accounts.bank, amount: 100_000 }, { account: accounts.companyPayable(`co-${w.id}`), amount: -100_000 }] })));
    // Own network, and the shop's own colours on the tracking page, are paid features.
    if (w.carrier || w.id === 'page') await db.insert(t.subscriptions).values({ companyId: `co-${w.id}`, planId: w.carrier ? 'capacity' : 'network', status: 'active' });
    if (w.carrier) await db.insert(t.carrierCompanies).values({ companyId: `co-${w.id}`, serviceAreaIds: [w.id] });
    await db.insert(t.seals).values(Array.from({ length: 20 }, (_, n) => ({ number: `E${i}-${1000 + n}`, companyId: `co-${w.id}` })));
    for (const r of w.riders) {
      const id = `${w.id}-${r.name}`, userId = await user(id);
      await db.insert(t.commuters).values({ id, userId, firstName: r.name, status: 'verified', verifiedAt: new Date(), reliabilityBp: 9500 });
      await db.insert(t.trustEvents).values(Array.from({ length: 30 }, () => ({ commuterId: id, reason: 'delivered_on_time' })));
      await db.insert(t.trips).values({ id: `${id}-trip`, commuterId: id, fromAreaId: w.id, toAreaId: w.id, fromPointId: `${w.id}-${r.from}`, toPointId: `${w.id}-${r.to}`, transportMode: 'bus', detourLimitMin: 15 });
      await db.insert(t.tripSchedules).values([0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ tripId: `${id}-trip`, weekday, departsAt: r.at })));
    }
    if (w.carrier) {
      const [net] = await db.insert(t.privateNetworks).values({ companyId: `co-${w.id}`, name: 'Own couriers' }).returning();
      await db.insert(t.networkMembers).values({ companyId: `co-${w.id}`, networkId: net!.id, commuterId: `${w.id}-own`, status: 'approved', priority: 0 });
    }
  }
  await db.update(t.users).set({ emailVerified: true }).where(inArray(t.users.id, (await db.select({ id: t.users.id }).from(t.users).where(eq(t.users.isDemo, false))).map((u) => u.id)));
  await planTripInstances(db, Date.now());
  await handle.close();
  console.log('Test database ready');
}
void main();
