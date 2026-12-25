import { z } from 'zod';
import { and, asc, eq } from 'drizzle-orm';
import { plans, points, pricingRules, settings, testimonials, workPreferences } from '@/db/schema';
import { defaultPricing } from '@/engines/pricing';
import { distanceMeters } from '@/engines/geo';
import { requireCommuter } from '../actor';
import * as C from '../company';
import { AppError } from '../errors';
import * as O from '../operations';
import { saveLogo, savePhoto } from '../photos';
import { hit } from '../rate-limit';
import * as S from '../shipments';
import { endpoint, idParams } from './kit';

const image = z.string().min(100).max(11_500_000);
const code = z.object({ code: z.string().regex(/^[2-9A-Za-z]{12}$/) });
const ok = { ok: true };
const words = (max: number) => z.string().trim().min(1).max(max);
const minute = z.int().min(0).max(1440);
const mode = z.object({ enabled: z.boolean(), maxParcels: z.int().min(1).max(30) });
const settingSchemas = {
  work_policies: z.object({ route: mode, on_demand: mode, full_time: mode }),
  notice: z.object({ active: z.boolean(), ar: z.string().trim().max(200), en: z.string().trim().max(200) }).refine((n) => !n.active || (n.ar && n.en), { message: 'both_languages' }),
  growth: z.object({ parcelsPerDay: z.int().min(0), averageFee: z.int().min(0), operatingDays: z.int().min(1).max(31) }),
} as const;
type Board = Awaited<ReturnType<typeof S.sameDayBoard>>;
let board: { at: number; rows: Board; next: Awaited<ReturnType<typeof S.nextSameDayBoard>> } | null = null;

export const networkApi = [
  // ---------- public ----------
  endpoint({ method: 'GET', path: '/pricing', tag: 'Network', summary: 'The current price rule and the plans', access: 'public', handler: async (c) => {
    const [[rule], items] = await Promise.all([c.db.select({ id: pricingRules.id, config: pricingRules.config, currency: pricingRules.currency }).from(pricingRules).where(and(eq(pricingRules.countryCode, 'EG'), eq(pricingRules.active, true))).limit(1), c.db.select().from(plans).where(eq(plans.active, true)).orderBy(asc(plans.monthlyPrice))]);
    return { currency: rule?.currency ?? 'EGP', rule: rule ? { ...rule.config, id: rule.id } : defaultPricing, plans: items };
  } }),
  endpoint({ method: 'GET', path: '/trust-levels', tag: 'Network', summary: 'What each trust level allows', access: 'public', handler: async (c) => ({ items: await S.trustPolicy(c.db) }) }),
  endpoint({ method: 'GET', path: '/testimonials', tag: 'Network', summary: 'Published testimonials, each with recorded consent', access: 'public', handler: async (c) => ({ items: await c.db.select({ id: testimonials.id, name: testimonials.name, role: testimonials.role, quoteAr: testimonials.quoteAr, quoteEn: testimonials.quoteEn }).from(testimonials).where(eq(testimonials.published, true)) }) }),
  endpoint({ method: 'GET', path: '/notice', tag: 'Network', summary: 'The site notice, when there is one', access: 'public', handler: async (c) => { const [n] = await c.db.select().from(settings).where(eq(settings.key, 'notice')); const v = n?.value as { active: boolean; ar: string; en: string } | undefined; return v?.active ? { ar: v.ar, en: v.en } : null; } }),
  endpoint({ method: 'GET', path: '/same-day', tag: 'Network', summary: 'Pairs of areas that can be served today, with cut-off times', access: 'public', handler: async (c) => {
    if (!board || Math.abs(c.now - board.at) > 60_000) { const rows = await S.sameDayBoard(c.db, c.now); board = { at: c.now, rows, next: rows.length ? null : await S.nextSameDayBoard(c.db, c.now) }; }
    return { asOf: new Date(board.at), items: board.rows, next: board.next };
  } }),
  // ---------- recipient ----------
  endpoint({ method: 'POST', path: '/track/{code}/code', tag: 'Tracking', summary: 'Show the handover code to whoever knows the last four digits of the phone', access: 'public', params: code, body: z.object({ last4: z.string().regex(/^\d{4}$/) }), handler: (c, i) => S.recipientCode(c.db, i.params.code, i.body.last4, c.now) }),
  endpoint({ method: 'POST', path: '/track/{code}/problem', tag: 'Tracking', summary: 'The recipient reports a problem', access: 'public', params: code, body: z.object({ details: z.string().trim().min(5).max(1000) }), handler: async (c, i) => { await S.recipientReport(c.db, i.params.code, i.body.details, c.now); return ok; } }),
  endpoint({ method: 'POST', path: '/track/{code}/reschedule', tag: 'Tracking', summary: 'The recipient picks a new time after a missed handover', access: 'public', params: code, body: z.object({ deadline: z.iso.datetime({ offset: true }) }), handler: async (c, i) => { await S.recipientReschedule(c.db, i.params.code, new Date(i.body.deadline), c.now); return ok; } }),
  endpoint({ method: 'GET', path: '/track/{code}/points', tag: 'Tracking', summary: 'Other points in the same area', access: 'public', params: code, handler: (c, i) => S.recipientPoints(c.db, i.params.code) }),
  endpoint({ method: 'POST', path: '/track/{code}/point', tag: 'Tracking', summary: 'Choose another point before anyone carries the parcel', access: 'public', params: code, body: z.object({ pointId: z.string().max(100) }), handler: async (c, i) => { await hit(c.db, `track-move:${c.ip}`, 10, 600_000, c.now); await S.recipientMove(c.db, i.params.code, i.body.pointId, c.now); return ok; } }),
  // ---------- parcels ----------
  endpoint({ method: 'POST', path: '/photos', tag: 'Custody', summary: 'Upload a parcel photo; location data is removed', access: 'user_or_key', body: z.object({ image }), handler: async (c, i) => { await hit(c.db, `photo:${c.ip}`, 60, 600_000, c.now); return savePhoto(c.actor, i.body.image); } }),
  endpoint({ method: 'GET', path: '/shipments/{id}/journey', tag: 'Shipments', summary: 'Who holds the parcel, every handover and every change', access: 'user_or_key', params: idParams, handler: (c, i) => S.journey(c.db, c.actor, i.params.id) }),
  endpoint({ method: 'GET', path: '/scan/{value}', tag: 'Custody', summary: 'What a scanned label or seal means to me', access: 'user', params: z.object({ value: z.string().min(4).max(40) }), handler: (c, i) => S.scan(c.db, c.actor, i.params.value) }),
  endpoint({ method: 'PUT', path: '/companies/{id}/logo', tag: 'Company', summary: 'Upload the logo on the tracking page', access: 'user', params: idParams, body: z.object({ image }), handler: (c, i) => saveLogo(c.db, c.actor, i.params.id, i.body.image) }),
  endpoint({ method: 'PATCH', path: '/companies/{id}', tag: 'Company', summary: 'Change the company profile', access: 'user', params: idParams, body: z.object({ name: words(80), industry: z.string().max(40).nullable().default(null), phone: z.string().max(25).nullable().default(null) }), handler: (c, i) => C.saveProfile(c.db, c.actor, i.params.id, i.body) }),
  endpoint({ method: 'POST', path: '/me/on-demand', tag: 'Commuter', summary: 'Be available near a public point for a few hours; only the nearest point is stored', access: 'user', body: z.object({ on: z.boolean(), hours: z.int().min(1).max(8).default(2), lat: z.number().min(-90).max(90).optional(), lng: z.number().min(-180).max(180).optional(), pointId: z.string().max(100).optional() }), handler: async (c, i) => {
    const commuterId = requireCommuter(c.actor);
    let point: { id: string; nameAr: string; nameEn: string } | undefined;
    if (i.body.on) {
      const all = await c.db.select().from(points).where(eq(points.active, true));
      const { lat, lng } = i.body;
      point = i.body.pointId ? all.find((p) => p.id === i.body.pointId) : lat !== undefined && lng !== undefined ? all.sort((a, b) => distanceMeters(a, { lat, lng }) - distanceMeters(b, { lat, lng }))[0] : undefined;
      if (!point) throw new AppError('invalid', { field: 'pointId' });
    }
    const set = { onDemandUntil: point ? new Date(c.now + i.body.hours * 3_600_000) : null, onDemandPointId: point?.id ?? null };
    await c.db.insert(workPreferences).values({ commuterId, ...set }).onConflictDoUpdate({ target: workPreferences.commuterId, set });
    return { until: set.onDemandUntil, point: point ? { id: point.id, ar: point.nameAr, en: point.nameEn } : null };
  } }),
  // ---------- owner ----------
  endpoint({ method: 'GET', path: '/admin/map', tag: 'Admin', summary: 'Waiting and moving parcels, and trips, by area', access: 'user', handler: (c) => O.networkMap(c.db, c.actor, c.now) }),
  endpoint({ method: 'GET', path: '/admin/analytics', tag: 'Admin', summary: 'The last 30 days', access: 'user', handler: (c) => O.analytics(c.db, c.actor, c.now) }),
  endpoint({ method: 'PUT', path: '/admin/points/{id}', tag: 'Admin', summary: 'Create (id "new") or change a point', access: 'user', params: idParams, body: z.object({ areaId: z.string().max(100), kind: z.enum(['meeting', 'partner_shop']), nameAr: words(100), nameEn: words(100), directionsAr: z.string().max(300).nullable().default(null), directionsEn: z.string().max(300).nullable().default(null), lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180), opensMin: minute, closesMin: minute, active: z.boolean() }), handler: (c, i) => O.savePoint(c.db, c.actor, i.params.id, i.body) }),
  endpoint({ method: 'PUT', path: '/admin/areas/{id}', tag: 'Admin', summary: 'Create (id "new") or change an area', access: 'user', params: idParams, body: z.object({ slug: z.string().regex(/^[a-z0-9-]{2,40}$/), nameAr: words(60), nameEn: words(60), lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180), live: z.boolean() }), handler: (c, i) => O.saveArea(c.db, c.actor, i.params.id, i.body) }),
  endpoint({ method: 'PUT', path: '/admin/lines/{id}', tag: 'Admin', summary: 'Change a line and its page', access: 'user', params: idParams, body: z.object({ nameAr: words(80), nameEn: words(80), published: z.boolean(), content: z.object({ ar: z.string().max(8000), en: z.string().max(8000) }).nullable() }), handler: (c, i) => O.saveLine(c.db, c.actor, i.params.id, i.body) }),
  endpoint({ method: 'PUT', path: '/admin/plans/{id}', tag: 'Admin', summary: 'Change a plan', access: 'user', params: idParams, body: z.object({ nameAr: words(60), nameEn: words(60), monthlyPrice: z.int().min(0).max(100_000_000), discountBp: z.int().min(0).max(5000), active: z.boolean() }), handler: (c, i) => O.savePlan(c.db, c.actor, i.params.id, i.body) }),
  endpoint({ method: 'PUT', path: '/admin/testimonials/{id}', tag: 'Admin', summary: 'Add (id "new") or change a testimonial', access: 'user', params: idParams, body: z.object({ name: words(80), role: words(80), quoteAr: z.string().max(500).nullable().default(null), quoteEn: z.string().max(500).nullable().default(null), consentNote: z.string().max(300).nullable().default(null), published: z.boolean() }), handler: (c, i) => O.saveTestimonial(c.db, c.actor, i.params.id, i.body) }),
  endpoint({ method: 'DELETE', path: '/admin/testimonials/{id}', tag: 'Admin', summary: 'Delete a testimonial', access: 'user', params: idParams, handler: async (c, i) => { await O.deleteTestimonial(c.db, c.actor, i.params.id); return ok; } }),
  endpoint({ method: 'PUT', path: '/admin/countries/{id}', tag: 'Admin', summary: 'Open or close a country and set its rules', access: 'user', params: idParams, body: z.object({ live: z.boolean(), transportModes: z.array(words(30)).max(12), identityDocuments: z.array(words(40)).max(12) }), handler: (c, i) => O.saveCountry(c.db, c.actor, i.params.id, i.body) }),
  endpoint({ method: 'POST', path: '/admin/leads/{id}', tag: 'Admin', summary: 'Move an enquiry on', access: 'user', params: idParams, body: z.object({ status: z.enum(['new', 'contacted', 'closed']) }), handler: (c, i) => O.setLeadStatus(c.db, c.actor, i.params.id, i.body.status) }),
  endpoint({ method: 'POST', path: '/admin/users/{id}/suspend', tag: 'Admin', summary: 'Suspend or restore an account', access: 'user', params: idParams, body: z.object({ suspended: z.boolean() }), handler: (c, i) => O.suspendUser(c.db, c.actor, i.params.id, i.body.suspended) }),
  endpoint({ method: 'PUT', path: '/admin/shops', tag: 'Admin', summary: 'Make a point a partner shop, or change it', access: 'user', body: z.object({ pointId: z.string().max(100), operatorEmail: z.email(), shelfCapacity: z.int().min(1).max(500), status: z.enum(['applied', 'active', 'paused']) }), handler: (c, i) => O.saveShop(c.db, c.actor, i.body) }),
  endpoint({ method: 'GET', path: '/admin/system', tag: 'Admin', summary: 'Which outside services are connected', access: 'user', handler: async (c) => O.systemStatus(c.actor) }),
  endpoint({ method: 'GET', path: '/companies/{id}/claims', tag: 'Money', summary: 'Claims made by the company', access: 'user_or_key', params: idParams, handler: async (c, i) => ({ items: await C.listClaims(c.db, c.actor, i.params.id) }) }),
  endpoint({ method: 'GET', path: '/companies/{id}/analytics', tag: 'Company', summary: 'What was sent, where to, and how it went, in 30 days', access: 'user_or_key', params: idParams, handler: (c, i) => C.companyAnalytics(c.db, c.actor, i.params.id, c.now) }),
  endpoint({ method: 'GET', path: '/admin/settings', tag: 'Admin', summary: 'Every platform setting', access: 'user', handler: (c) => O.readSettings(c.db, c.actor) }),
  endpoint({ method: 'PUT', path: '/admin/settings/{key}', tag: 'Admin', summary: 'Change a platform setting', access: 'user', params: z.object({ key: z.enum(['work_policies', 'notice', 'growth']) }), body: z.unknown(), handler: (c, i) => O.saveSetting(c.db, c.actor, i.params.key, settingSchemas[i.params.key].parse(i.body)) }),
];
