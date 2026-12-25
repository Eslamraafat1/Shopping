/**
 * npm run simulate: one full commuting day, played in fast-forward through the real API, engines and ledger.
 * SIMULATION: invented parcels on the demo network. It uses its own database, never yours.
 *   npm run simulate                 in memory, prints the timetable
 *   npm run simulate -- --save       keeps the day in .data-sim, so the dashboards can show it:
 *                                    BELMARRA_DATA_DIR=.data-sim npm run dev
 *   npm run simulate -- --parcels=80 how many orders the companies place (default 48)
 */
import { existsSync, rmSync } from 'node:fs';
import { hashPassword } from 'better-auth/crypto';
import { eq, inArray, isNull, sql } from 'drizzle-orm';
import sharp from 'sharp';
import { openDatabase, type Database } from '../src/db/client';
import { demoBrands, demoItems, demoLines, demoNames, demoPassword } from '../src/db/demo-data';
import { accounts, commuters, companies, companyMembers, custodyRecords, ledgerEntries, matchOffers, partnerShops, shipmentLegs, shipments, users } from '../src/db/schema';
import { seedConfiguration, seedDemo } from '../src/db/seed';
import { fromWall, HOUR, MINUTE, toWall } from '../src/engines/time';
import { handle } from '../src/server/api';
import { createAuth } from '../src/server/auth';
import { jobs } from '../src/server/jobs';

const TZ = 'Africa/Cairo', STEP = 15 * MINUTE;
const option = (n: string, d: number): number => Number(process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] ?? d);
/** The same day every time it is run. */
let seedValue = 20261224;
const dice = (): number => { seedValue = (Math.imul(seedValue, 1664525) + 1013904223) >>> 0; return seedValue / 2 ** 32; };

type Shipment = { id: string; code: string; state: string };
type Carry = { shipmentId: string; status: string; state: string; relay: boolean; early: boolean; last: boolean; pickupAt: string | null; dropoffAt: string | null; cod: number };

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') throw new Error('The simulation refuses to run in production');
  const save = process.argv.includes('--save'), parcels = option('parcels', 48), real = Date.now();
  if (save) { process.env.BELMARRA_DATA_DIR = '.data-sim'; if (existsSync('.data-sim')) rmSync('.data-sim', { recursive: true }); }
  process.env.UPLOAD_DIR = save ? '.data-sim/uploads' : `${process.env.TEMP ?? '.'}/belmarra-sim-uploads`;
  // The demo commuters rest on Friday, so a Friday plays the day before.
  const here = toWall(Date.now(), TZ), date = here.weekday === 5 ? toWall(Date.now() - 24 * HOUR, TZ).date : here.date;
  const at = (clock: string): number => fromWall(date, clock, TZ);
  const store = await openDatabase(save ? undefined : 'memory', { bulk: true }), db: Database = store.db;
  await store.migrate(); await seedConfiguration(db); await seedDemo(db, at('05:30'));
  // Demo riders and owners get the demo password, so everyone signs in the ordinary way.
  const password = await hashPassword(demoPassword);
  const without = await db.select({ id: users.id }).from(users).leftJoin(accounts, eq(accounts.userId, users.id)).where(isNull(accounts.id));
  await db.insert(accounts).values(without.map((u) => ({ userId: u.id, accountId: u.id, providerId: 'credential', password })));

  const photo64 = (await sharp({ create: { width: 320, height: 240, channels: 3, background: '#c99a5b' } }).jpeg().toBuffer()).toString('base64');
  const auth = createAuth(db), cookies = new Map<string, string>(), people = await db.select().from(users);
  let now = at('06:00'), step = 0;
  const cookie = async (userId: string): Promise<string> => {
    const old = cookies.get(userId); if (old) return old;
    const r = await auth.handler(new Request('http://localhost:4310/api/auth/sign-in/email', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://localhost:4310' }, body: JSON.stringify({ email: people.find((p) => p.id === userId)!.email, password: demoPassword }) }));
    if (!r.ok) throw new Error(`Sign-in failed: ${await r.text()}`);
    const c = r.headers.getSetCookie().map((x) => x.split(';')[0]).join('; ');
    cookies.set(userId, c); return c;
  };
  const refused: Record<string, number> = {};
  const call = async <R,>(userId: string | null, method: string, path: string, body?: unknown): Promise<R | null> => {
    const r = await handle(new Request(`http://localhost:4310/api/v1${path}`, { method, headers: { 'content-type': 'application/json', 'idempotency-key': `sim-${step++}`, 'x-forwarded-for': `10.0.${step % 250}.${Math.floor(step / 250) % 250}`, ...(userId ? { cookie: await cookie(userId) } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }), { db, auth, now });
    const answer = (await r.json()) as { error?: { code: string } };
    if (!r.ok) { const k = answer.error?.code ?? String(r.status); if (process.env.TRACE) console.log(method, path, JSON.stringify(answer)); refused[k] = (refused[k] ?? 0) + 1; return null; }
    return answer as R;
  };

  const riders = await db.select({ id: commuters.id, userId: commuters.userId, name: commuters.firstName }).from(commuters).where(eq(commuters.status, 'verified'));
  const members = await db.select({ company: companyMembers.companyId, userId: companyMembers.userId, kind: companies.kind, industry: companies.industry }).from(companyMembers).innerJoin(companies, eq(companies.id, companyMembers.companyId));
  const [shop] = await db.select({ userId: partnerShops.operatorUserId }).from(partnerShops).limit(1), finance = people.find((p) => p.staffRole === 'finance')!.id;
  // Orders cluster around midday, as shops take them; most go along one line, and some need a change of line.
  const plan = Array.from({ length: parcels }, (_, n) => {
    const line = demoLines[Math.floor(dice() * demoLines.length)]!, stops = dice() < 0.5 ? line.stops : [...line.stops].reverse(), a = Math.floor(dice() * (stops.length - 1)), b = a + 1 + Math.floor(dice() * (stops.length - a - 1));
    // People ride into town in the morning, so an order that needs two lines has to start early.
    const across = dice() < 0.2, late = ['heliopolis', 'abbassia', 'nasr-city', 'new-cairo'] as const;
    return { n, when: at('06:30') + Math.floor(((dice() + dice()) / 2) * (across ? 1.5 : 9) * 60) * MINUTE, from: across ? 'meet-shubra' : `meet-${stops[a]![0]}`, to: across ? `meet-${late[Math.floor(dice() * late.length)]!}` : `meet-${stops[b]![0]}`, member: members[Math.floor(dice() * members.length)]!, misses: dice() < 0.08 };
  }).sort((x, y) => x.when - y.when);
  const mine = new Map<string, (typeof plan)[number] & { phone: string; code: string }>(), seen = { offers: 0, refusals: 0, sameDay: 0 };
  console.log(`SIMULATION, ${date}: ${parcels} invented orders, ${riders.length} demo commuters.\n`);

  for (; now <= at('23:00'); now += STEP) {
    const did = { orders: 0, accepted: 0, picked: 0, relayed: 0, delivered: 0, missed: 0 };
    while (plan[0] && plan[0].when <= now) {
      const p = plan.shift()!, industry = demoBrands.find((b) => b[2] === p.member.industry)?.[2] ?? 'fashion', [description, size, weightG, value] = demoItems[industry]!, phone = `0100001${String(1000 + p.n)}`;
      const s = await call<Shipment>(p.member.userId, 'POST', `/companies/${p.member.company}/shipments`, { category: industry, description, size, weightG, declaredValue: value, cod: p.n % 4 === 0 ? 0 : value, originPointId: p.from, destinationPointId: p.to, recipientFirstName: demoNames[p.n % demoNames.length], recipientPhone: phone, deadline: new Date(at('23:00')).toISOString() });
      if (!s) continue;
      mine.set(s.id, { ...p, phone, code: s.code }); did.orders++;
      await call(p.member.userId, 'POST', `/shipments/${s.id}/confirm`);
    }
    for (const name of ['expire-offers', 'match'] as const) await jobs[name].run(db, now);
    // Only people with something waiting open the app.
    const asked = new Set((await db.select({ id: matchOffers.commuterId }).from(matchOffers).where(eq(matchOffers.status, 'open'))).map((x) => x.id));
    for (const r of riders.filter((x) => asked.has(x.id))) {
      const offers = (await call<{ items: { id: string }[] }>(r.userId, 'GET', '/offers'))?.items ?? [];
      for (const o of offers) {
        seen.offers++;
        if (dice() < 0.12) { seen.refusals++; await call(r.userId, 'POST', `/offers/${o.id}/refuse`); }
        else if (await call(r.userId, 'POST', `/offers/${o.id}/accept`)) did.accepted++;
      }
    }
    // Each sender photographs and seals what has found a trip.
    for (const m of new Map(members.map((x) => [x.company, x])).values()) {
      const list = (await call<{ items: Shipment[] }>(m.userId, 'GET', `/companies/${m.company}/shipments?state=matched&limit=50`))?.items ?? [];
      for (const s of list.filter((x) => mine.has(x.id) && x.state === 'matched')) {
        const [stock, photo] = [await call<{ next: string[] }>(m.userId, 'GET', `/companies/${m.company}/seals`), await call<{ key: string }>(m.userId, 'POST', '/photos', { image: photo64 })];
        if (stock?.next[0] && photo) await call(m.userId, 'POST', `/shipments/${s.id}/seal`, { sealNumber: stock.next[0], photoKey: photo.key, contentsMatch: true });
      }
    }
    const busy = new Set((await db.select({ id: shipmentLegs.commuterId }).from(shipmentLegs).where(inArray(shipmentLegs.status, ['accepted', 'carrying']))).map((x) => x.id));
    for (const r of riders.filter((x) => busy.has(x.id))) {
      const home = await call<{ carrying: Carry[] }>(r.userId, 'GET', '/me/commuter');
      for (const c of home?.carrying ?? []) {
        const p = mine.get(c.shipmentId); if (!p) continue;
        const j = await call<{ seal: { number: string } | null }>(r.userId, 'GET', `/shipments/${c.shipmentId}/journey`), seal = j?.seal?.number ?? '';
        const pass = (who: string, to: string, code: string, extra = {}) => call(who, 'POST', `/shipments/${c.shipmentId}/handover`, { to, sealNumber: seal, sealIntact: true, code, occurredAt: new Date(now).toISOString(), clientKey: `sim-${c.shipmentId}-${step}`, ...extra });
        const due = (t: string | null): boolean => t !== null && Date.parse(t) <= now;
        if (c.status === 'accepted' && !c.early && c.state === (c.relay ? 'ready_for_handover' : 'sealed') && due(c.pickupAt)) {
          const code = await call<{ step: { code: string } | null }>(c.relay ? shop!.userId : p.member.userId, 'GET', `/shipments/${c.shipmentId}/code`);
          if (code?.step && (await pass(r.userId, 'commuter', code.step.code))) did.picked++;
        } else if (c.status === 'carrying' && c.state === 'in_transit' && due(c.dropoffAt)) {
          if (!c.last) {
            const code = await call<{ step: { code: string } | null }>(r.userId, 'GET', `/shipments/${c.shipmentId}/code`);
            if (code?.step && (await pass(shop!.userId, 'point', code.step.code))) did.relayed++;
          } else if (p.misses) {
            p.misses = false;
            if (await call(r.userId, 'POST', `/shipments/${c.shipmentId}/failed-handover`, { reason: 'no_answer' })) { did.missed++; await call(p.member.userId, 'POST', `/shipments/${c.shipmentId}/return`); }
          } else {
            const code = await call<{ code: string }>(null, 'POST', `/track/${p.code}/code`, { last4: p.phone.slice(-4) });
            if (code && (await pass(r.userId, 'recipient', code.code, c.cod ? { cashReceived: c.cod } : {}))) did.delivered++;
          }
        } else if (c.state === 'returning') {
          const code = await call<{ step: { code: string } | null }>(r.userId, 'GET', `/shipments/${c.shipmentId}/code`);
          if (code?.step) await pass(p.member.userId, 'company', code.step.code);
        }
      }
    }
    if (Object.values(did).some((n) => n > 0)) console.log(`${toWall(now, TZ).time}  ${([['orders', did.orders], ['found a trip', did.accepted], ['picked up', did.picked], ['relayed', did.relayed], ['delivered', did.delivered], ['nobody there', did.missed]] as const).filter(([, n]) => n > 0).map(([k, n]) => `${String(n).padStart(2)} ${k}`).join('   ')}`);
  }
  // Night: finance counts the cash that came in.
  const held = (await call<{ items: { shipmentId: string; status: string }[] }>(finance, 'GET', '/admin/lists/cash'))?.items.filter((x) => x.status === 'held' && mine.has(x.shipmentId)).map((x) => x.shipmentId) ?? [];
  if (held.length > 0) await call(finance, 'POST', '/cash/deposits', { shipmentIds: held });

  const all = (await db.select().from(shipments)).filter((s) => mine.has(s.id)), states: Record<string, number> = {};
  for (const s of all) states[s.state] = (states[s.state] ?? 0) + 1;
  const [books] = await db.select({ sum: sql<string>`coalesce(sum(${ledgerEntries.amount}), 0)` }).from(ledgerEntries);
  const legs = await db.select().from(shipmentLegs), hands = await db.select().from(custodyRecords);
  const relays = all.filter((s) => legs.filter((g) => g.shipmentId === s.id).length > 1).length, done = all.filter((s) => ['delivered', 'settled'].includes(s.state));
  console.log(`\nEnd of the day: ${Object.entries(states).map(([k, n]) => `${n} ${k}`).join(', ')}.`);
  console.log(`${done.length} of ${all.length} arrived the same day, ${relays} planned as a relay, ${hands.filter((h) => mine.has(h.shipmentId)).length} handovers signed, ${held.length} cash parcels banked.`);
  console.log(`${seen.offers} offers, ${seen.refusals} refused without penalty. Refused requests: ${Object.entries(refused).map(([k, n]) => `${n} ${k}`).join(', ') || 'none'}.`);
  console.log(`Books balance: ${Number(books!.sum) === 0 ? 'yes' : `NO, off by ${books!.sum}`}. Took ${((Date.now() - real) / 1000).toFixed(0)}s.`);
  await store.close();
  if (Number(books!.sum) !== 0) process.exitCode = 1;
}
void main();
