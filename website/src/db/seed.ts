import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { count, eq, inArray, sql } from 'drizzle-orm';
import { brand } from '@/config/brand';
import { accounts, balanced } from '@/engines/ledger';
import { fromWall, HOUR, toWall } from '@/engines/time';
import { defaultPricing } from '@/engines/pricing';
import { defaultTrustPolicy } from '@/engines/trust';
import { loadUserActor, type UserActor } from '@/server/actor';
import { store } from '@/server/adapters/storage';
import { createAuth } from '@/server/auth';
import { unseal } from '@/server/crypto';
import { post } from '@/server/ledger';
import * as S from '@/server/shipments';
import { planTripInstances } from '@/server/trips';
import { lineTexts } from '@/content/line-texts';
import type { Database } from './client';
import { demoAccounts, demoAreas, demoBrands, demoItems, demoLines, demoNames, demoPassword, type AreaSlug } from './demo-data';
import * as t from './schema';

const pointOf = (a: string, kind: 'meet' | 'shop' = 'meet'): string => `${kind}-${a}`;
const SHOPS: AreaSlug[] = ['ramses', 'downtown', 'giza', 'abbassia'];

/** Real configuration: countries, trust levels, prices and plans. Safe in production. */
export async function seedConfiguration(db: Database): Promise<void> {
  const c = brand.countries;
  await db.insert(t.countries).values([
    { code: 'EG', nameAr: 'مصر', nameEn: 'Egypt', currency: 'EGP', timeZone: c.EG.timeZone, dialCode: '20', transportModes: ['metro', 'train', 'bus', 'microbus', 'monorail', 'tram'], identityDocuments: ['national_id_front', 'national_id_back', 'selfie'], live: true },
    { code: 'SA', nameAr: 'السعودية', nameEn: 'Saudi Arabia', currency: 'SAR', timeZone: c.SA.timeZone, dialCode: '966', transportModes: ['metro', 'train', 'bus'], identityDocuments: ['national_id_front', 'selfie'] },
    { code: 'AE', nameAr: 'الإمارات', nameEn: 'United Arab Emirates', currency: 'AED', timeZone: c.AE.timeZone, dialCode: '971', transportModes: ['metro', 'tram', 'bus'], identityDocuments: ['national_id_front', 'national_id_back', 'selfie'] },
  ]).onConflictDoNothing();
  await db.insert(t.trustLevels).values(defaultTrustPolicy.map((l) => ({ ...l }))).onConflictDoNothing();
  await db.insert(t.pricingRules).values({ id: defaultPricing.id, countryCode: 'EG', name: 'Cairo launch', config: defaultPricing, active: true }).onConflictDoNothing();
  await db.insert(t.plans).values([
    { id: 'start', slug: 'start', nameAr: 'البداية', nameEn: 'Start', audience: 'brand', monthlyPrice: 0, features: ['open_network', 'tracking', 'cod'] },
    { id: 'network', slug: 'network', nameAr: 'الشبكة', nameEn: 'Network', audience: 'brand', monthlyPrice: 49_900, discountBp: 1000, features: ['open_network', 'private_network', 'tracking', 'branded_tracking', 'cod', 'api'] },
    { id: 'capacity', slug: 'capacity', nameAr: 'السعة', nameEn: 'Capacity', audience: 'carrier', monthlyPrice: 149_900, discountBp: 1000, features: ['overflow', 'white_label', 'forecast', 'api'] },
  ]).onConflictDoNothing();
}

export async function seedDemo(db: Database, now = Date.now(), log: (m: string) => void = () => {}): Promise<void> {
  if (process.env.NODE_ENV === 'production') throw new Error('Demo data refuses to run in production');
  const [existing] = await db.select({ n: count() }).from(t.areas);
  if ((existing?.n ?? 0) > 0) { await equipDemoCompanies(db); log('Demo data is already there.'); return; }
  const today = toWall(now, 'Africa/Cairo').date;

  await db.insert(t.cities).values({ id: 'greater-cairo', countryCode: 'EG', slug: 'greater-cairo', nameAr: 'القاهرة الكبرى', nameEn: 'Greater Cairo', live: true });
  await db.insert(t.areas).values(demoAreas.map(([slug, nameAr, nameEn, lat, lng]) => ({ id: slug, cityId: 'greater-cairo', slug, nameAr, nameEn, lat, lng, live: true })));
  await db.insert(t.points).values(demoAreas.flatMap(([slug, ar, en, lat, lng]) => [
    { id: pointOf(slug), areaId: slug, kind: 'meeting' as const, nameAr: `نقطة لقاء ${ar}`, nameEn: `${en} meeting point`, lat, lng, isDemo: true },
    ...(SHOPS.includes(slug) ? [{ id: pointOf(slug, 'shop'), areaId: slug, kind: 'partner_shop' as const, nameAr: `محل شريك ${ar} (تجريبي)`, nameEn: `${en} partner shop (demo)`, lat: lat + 0.0008, lng: lng + 0.0006, isDemo: true }] : []),
  ]));
  await db.insert(t.lines).values(demoLines.map((l) => ({ id: l.slug, slug: l.slug, nameAr: l.ar, nameEn: l.en, mode: l.mode, color: l.color, published: true, content: lineTexts[l.slug] ?? null })));
  await db.insert(t.lineStops).values(demoLines.flatMap((l) => l.stops.map(([a, m], position) => ({ lineId: l.slug, pointId: pointOf(a), position, minutesFromStart: m }))));

  // Accounts go through the real sign-up, so their passwords are hashed the real way.
  const auth = createAuth(db);
  const account = new Map<string, string>();
  for (const [role, email] of demoAccounts) {
    const made = await auth.api.signUpEmail({ body: { email, password: demoPassword, name: `Demo ${role}` } });
    account.set(role, made.user.id);
  }
  await db.update(t.users).set({ isDemo: true }).where(inArray(t.users.id, [...account.values()]));
  for (const role of ['admin', 'finance', 'support'] as const) await db.update(t.users).set({ staffRole: role }).where(inArray(t.users.id, [account.get(role)!]));

  await db.insert(t.partnerShops).values(SHOPS.map((a) => ({ pointId: pointOf(a, 'shop'), operatorUserId: account.get('point')!, shelfCapacity: 24, status: 'active' as const })));

  const extra = (id: string, name: string) => ({ id, name, email: `${id}@demo.belmarra.test`, isDemo: true });
  await db.insert(t.users).values([...demoBrands.slice(1).map(([s, n]) => extra(`owner-${s}`, n)), extra('owner-carrier-2', 'Demo carrier 2'), ...demoNames.slice(1).map((n, i) => extra(`rider-${i + 1}`, n))]);
  await db.insert(t.companies).values([
    ...demoBrands.map(([slug, name, industry]) => ({ id: slug, kind: 'brand' as const, name, slug, industry, status: 'verified' as const, isDemo: true })),
    { id: 'sareea', kind: 'carrier' as const, name: 'سريعة للشحن (تجريبي)', slug: 'sareea', status: 'verified' as const, isDemo: true },
    { id: 'tareeq', kind: 'carrier' as const, name: 'طريق للشحن (تجريبي)', slug: 'tareeq', status: 'verified' as const, isDemo: true },
  ]);
  await db.insert(t.companyMembers).values([
    ...demoBrands.map(([slug], i) => ({ companyId: slug, userId: i === 0 ? account.get('company')! : `owner-${slug}`, role: 'owner' as const })),
    { companyId: 'sareea', userId: account.get('carrier')!, role: 'carrier_manager' as const }, { companyId: 'tareeq', userId: 'owner-carrier-2', role: 'carrier_manager' as const },
  ]);
  await db.insert(t.companyBranding).values(demoBrands.map(([slug, name, , , color]) => ({ companyId: slug, displayName: name, color })));
  await db.insert(t.carrierCompanies).values([{ companyId: 'sareea', serviceAreaIds: ['downtown', 'dokki', 'giza'] }, { companyId: 'tareeq', serviceAreaIds: ['nasr-city', 'heliopolis'] }]);
  const senders = [...demoBrands.map(([s]) => s as string), 'sareea', 'tareeq'];
  await db.insert(t.seals).values(senders.flatMap((c, i) => Array.from({ length: 40 }, (_, n) => ({ number: `BM-${String((i + 1) * 1000 + n).padStart(6, '0')}`, companyId: c }))));

  // 24 commuters over the lines, both directions, in all four ways of working.
  const riders = demoNames.map((name, i) => ({ id: `commuter-${i}`, userId: i === 0 ? account.get('commuter')! : `rider-${i}`, name, i }));
  await db.insert(t.commuters).values(riders.map((r) => ({ id: r.id, userId: r.userId, firstName: r.name, status: r.i >= 22 ? 'in_review' as const : 'verified' as const, verifiedAt: r.i >= 22 ? null : new Date(now), reliabilityBp: 8800 + (r.i % 5) * 250, isDemo: true })));
  await db.insert(t.trustEvents).values(riders.flatMap((r) => Array.from({ length: [32, 80, 12, 45, 210][r.i % 5]! }, () => ({ commuterId: r.id, reason: 'delivered_on_time' }))));
  const trips: (typeof t.trips.$inferInsert)[] = [], schedules: (typeof t.tripSchedules.$inferInsert)[] = [], windows: (typeof t.availability.$inferInsert)[] = [];
  for (const r of riders) {
    const line = demoLines[r.i % demoLines.length]!;
    const ends = [line.stops[0]![0], line.stops.at(-1)![0]] as const;
    const out = 7 * 60 + ((r.i * 25) % 300);
    for (const [way, minute] of [[0, out], [1, out + 8 * 60]] as const) {
      const id = `trip-${r.i}-${way}`, from = ends[way]!, to = ends[1 - way]!;
      trips.push({ id, commuterId: r.id, lineId: line.slug, fromAreaId: from, toAreaId: to, fromPointId: pointOf(from), toPointId: pointOf(to), transportMode: line.mode, detourLimitMin: 10 + (r.i % 3) * 5, freeUnits: 3 + (r.i % 2) * 3, maxWeightG: 4000 });
      for (const weekday of [0, 1, 2, 3, 4, 6]) schedules.push({ tripId: id, weekday, departsAt: `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}` });
    }
    const all = [0, 1, 2, 3, 4, 5, 6], w = (mode: 'route' | 'on_demand' | 'full_time', startMin: number, endMin: number, maxParcels: number) => windows.push({ commuterId: r.id, mode, days: all, startMin, endMin, maxParcels });
    if (r.i % 4 === 0) w('route', 0, 1439, 2);
    if (r.i % 4 === 1) w('on_demand', 0, 1439, 3);
    if (r.i % 4 === 2) w('full_time', 0, 1439, 8);
    if (r.i % 4 === 3) { w('route', 0, 960, 2); w('on_demand', 960, 1439, 3); }
  }
  await db.insert(t.trips).values(trips); await db.insert(t.tripSchedules).values(schedules); await db.insert(t.availability).values(windows);
  await planTripInstances(db, now);
  const [network] = await db.insert(t.privateNetworks).values({ companyId: 'layla-wear', name: 'شبكة ليلى' }).returning();
  await db.insert(t.networkMembers).values([0, 1, 5, 6].map((i, n) => ({ companyId: 'layla-wear', networkId: network!.id, commuterId: `commuter-${i}`, status: 'approved' as const, priority: n })));
  await db.insert(t.capacityRequests).values([{ companyId: 'sareea', areaId: 'giza', startsOn: today, endsOn: toWall(now + 14 * 24 * HOUR, 'Africa/Cairo').date, dailyVolume: 40, coveredDaily: 12, status: 'partly_covered' as const }]);
  await equipDemoCompanies(db);
  log('Network, companies and commuters are ready. Moving some parcels...');
  await moveParcels(db, now, log);
}

/** Demo companies hold a balance and the plans their screens show. Safe to repeat, so an older demo gets them too. */
async function equipDemoCompanies(db: Database): Promise<void> {
  // The photo every demo parcel shows: one of our own rendered pictures.
  await store().put('demo/parcel', await sharp(readFileSync('public/images/read-packing-1200.webp')).jpeg({ quality: 80 }).toBuffer());
  const demo = (await db.select({ id: t.companies.id }).from(t.companies).where(eq(t.companies.isDemo, true))).map((c) => c.id);
  for (const id of demo) await db.transaction((tx) => post(tx, balanced({ key: `demo-topup:${id}`, kind: 'payment_top_up', currency: 'EGP', lines: [{ account: accounts.bank, amount: 500_000 }, { account: accounts.companyPayable(id), amount: -500_000 }] })));
  const paid = new Set((await db.select({ id: t.subscriptions.companyId }).from(t.subscriptions)).map((s) => s.id));
  const wanted = [['layla-wear', 'network'], ['sareea', 'capacity'], ['tareeq', 'capacity']].filter(([id]) => demo.includes(id!) && !paid.has(id!));
  if (wanted.length > 0) await db.insert(t.subscriptions).values(wanted.map(([companyId, planId]) => ({ companyId: companyId!, planId: planId!, status: 'active' as const })));
}

/** Runs real shipments through the real service, stopping each at a different stage. */
async function moveParcels(db: Database, now: number, log: (m: string) => void): Promise<void> {
  const people = await db.select({ id: t.commuters.id, userId: t.commuters.userId }).from(t.commuters);
  const actors = new Map<string, UserActor>();
  for (const p of people) actors.set(p.id, await loadUserActor(db, p.userId));
  const [op] = await db.select({ userId: t.partnerShops.operatorUserId }).from(t.partnerShops).limit(1);
  const point = await loadUserActor(db, op!.userId);
  const finance = await loadUserActor(db, (await db.select().from(t.users)).find((u) => u.staffRole === 'finance')!.id);
  // [from, to, where to stop]. Different lines on each side make a relay.
  const plan: [string, string, string, 'draft' | 'matching' | 'matched' | 'sealed' | 'carrying' | 'delivered' | 'settled' | 'incident' | 'failed'][] = [
    ['layla-wear', 'downtown', 'helwan', 'settled'], ['layla-wear', 'downtown', 'giza', 'delivered'], ['layla-wear', 'ramses', 'maadi', 'carrying'], ['layla-wear', 'downtown', 'shubra', 'matching'], ['layla-wear', 'downtown', 'maadi', 'draft'],
    ['khatwa', 'nasr-city', 'ramses', 'settled'], ['reeha', 'dokki', 'shubra', 'sealed'], ['halaq', 'maadi', 'downtown', 'failed'], ['waraqa', 'downtown', 'heliopolis', 'settled'], ['eidein', 'heliopolis', 'downtown', 'matched'],
    ['qitaa', 'ramses', 'new-cairo', 'incident'], ['tabaa', 'giza', 'october', 'settled'], ['sareea', 'dokki', 'giza', 'carrying'], ['sareea', 'shubra', 'giza', 'matching'], ['tareeq', 'abbassia', 'nasr-city', 'delivered'],
    ['layla-wear', 'maadi', 'heliopolis', 'settled'], ['reeha', 'dokki', 'heliopolis', 'matching'],
  ];
  const tally: Record<string, number> = {};
  const nextSeal = new Map<string, number>();
  for (const [n, [company, from, to, stop]] of plan.entries()) {
    const brandRow = demoBrands.find(([s]) => s === company);
    const category = brandRow?.[2] ?? 'fashion';
    const [description, size, weightG, value] = demoItems[category]!;
    const [member] = await db.select().from(t.companyMembers).where(inArray(t.companyMembers.companyId, [company])).limit(1);
    const owner = await loadUserActor(db, member!.userId);
    const cod = n % 3 === 1 ? 0 : value;
    let s = await S.createShipment(db, owner, company, { category, description, size, weightG, declaredValue: value, cod, originPointId: pointOf(from), destinationPointId: pointOf(to), recipientFirstName: demoNames[(n * 7) % demoNames.length]!,
      recipientPhone: `0100000${String(1000 + n)}`, deadline: new Date(fromWall(toWall(now + 36 * HOUR, 'Africa/Cairo').date, '23:00', 'Africa/Cairo')).toISOString() }, `demo-${n}`, now);
    const finish = (): void => { tally[s.state] = (tally[s.state] ?? 0) + 1; };
    if (stop === 'draft') { finish(); continue; }
    s = await S.confirmShipment(db, owner, s.id, now);
    if (stop === 'matching') { finish(); continue; }
    for (let guard = 0; guard < 6 && s.state === 'matching'; guard++) {
      let moved = false;
      for (const a of actors.values()) {
        if (s.state !== 'matching') break;
        const offer = (await S.myOffers(db, a, now)).find((o) => o.shipmentId === s.id);
        if (!offer) continue;
        try { s = await S.acceptOffer(db, a, offer.id, now); moved = true; } catch { /* over a trust limit: the next person is asked */ }
      }
      if (!moved) break;
    }
    if (s.state !== 'matched' || stop === 'matched') { finish(); continue; }
    const k = nextSeal.get(company) ?? 0; nextSeal.set(company, k + 1);
    const senders = [...demoBrands.map(([x]) => x as string), 'sareea', 'tareeq'];
    const sealNumber = `BM-${String((senders.indexOf(company) + 1) * 1000 + k).padStart(6, '0')}`;
    s = await S.sealShipment(db, owner, s.id, { sealNumber, photoKey: 'demo/parcel', contentsMatch: true }, now);
    if (stop === 'sealed') { finish(); continue; }
    let clock = now, key = 0;
    const pass = async (who: UserActor, party: 'commuter' | 'point' | 'recipient', code: string, intact = true) => {
      clock += 60_000;
      s = await S.recordHandover(db, who, s.id, { to: party, sealNumber, sealIntact: intact, code, occurredAt: new Date(clock).toISOString(), clientKey: `demo-${n}-${key++}-key`, ...(party === 'recipient' && cod > 0 ? { cashReceived: cod } : {}) }, clock);
    };
    const legs = (await db.select().from(t.shipmentLegs).where(inArray(t.shipmentLegs.shipmentId, [s.id]))).sort((a, b) => a.position - b.position);
    for (const [i, leg] of legs.entries()) {
      const rider = actors.get(leg.commuterId!)!;
      await pass(rider, 'commuter', (await S.codeToShow(db, i === 0 ? owner : point, s.id))!.code);
      if (i < legs.length - 1) await pass(point, 'point', (await S.codeToShow(db, rider, s.id))!.code);
    }
    const last = actors.get(legs.at(-1)!.commuterId!)!;
    const code = unseal(s.handoverCodeCipher, `shipment-code:${s.id}`);
    if (stop === 'failed') s = await S.failHandover(db, last, s.id, 'no_answer');
    if (stop === 'incident') { await pass(last, 'recipient', code, false).catch(() => undefined); s = await S.getShipment(db, owner, s.id); }
    if (stop === 'delivered' || stop === 'settled') await pass(last, 'recipient', code);
    if (stop === 'settled' && s.state === 'delivered') [s] = (await S.depositCash(db, finance, [s.id], clock)) as [typeof s];
    finish();
  }
  // Notices about parcels that have already moved on were seen at the time.
  await db.execute(sql`update notifications set read_at = now() where read_at is null and data->>'shipmentId' in (select id from shipments where state not in ('matching', 'matched', 'sealed', 'handover_failed'))`);
  log(`Parcels by state: ${Object.entries(tally).map(([k, v]) => `${k} ${v}`).join(', ')}`);
}
