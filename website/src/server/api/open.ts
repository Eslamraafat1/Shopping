import { z } from 'zod';
import { and, asc, eq } from 'drizzle-orm';
import { areas, companyBranding, leads, lines, lineStops, points } from '@/db/schema';
import { sizeSchema, workModeSchema } from '@/contract/shipments';
import { toE164 } from '@/engines/phone';
import { AppError } from '../errors';
import { allows, planOf } from '../plans';
import { hit } from '../rate-limit';
import { quotePromise, track } from '../shipments';
import { endpoint } from './kit';

export const openApi = [
  endpoint({ method: 'GET', path: '/areas', tag: 'Network', summary: 'Areas on the network', access: 'public',
    handler: async (c) => ({ items: await c.db.select().from(areas).orderBy(asc(areas.slug)) }) }),
  endpoint({ method: 'GET', path: '/points', tag: 'Network', summary: 'Meeting points and partner shops', access: 'public',
    handler: async (c) => ({ items: await c.db.select().from(points).where(eq(points.active, true)).orderBy(asc(points.id)) }) }),
  endpoint({ method: 'GET', path: '/lines', tag: 'Network', summary: 'Lines with their stops in order', access: 'public', handler: async (c) => {
    const [all, stops] = await Promise.all([c.db.select().from(lines).orderBy(asc(lines.slug)), c.db.select().from(lineStops).orderBy(asc(lineStops.lineId), asc(lineStops.position))]);
    return { items: all.map((l) => ({ ...l, stops: stops.filter((s) => s.lineId === l.id).map(({ pointId, minutesFromStart }) => ({ pointId, minutesFromStart })) })) };
  } }),
  endpoint({ method: 'GET', path: '/promise', tag: 'Network', summary: 'Whether this pair of points can really be served, and by when', access: 'public',
    query: z.object({ from: z.string().max(100), to: z.string().max(100), size: sizeSchema.default('M'), mode: workModeSchema.default('route'), deadline: z.iso.datetime({ offset: true }) }),
    handler: async (c, i) => {
      await hit(c.db, `promise:${c.ip}`, 60, 60_000, c.now);
      const deadline = new Date(i.query.deadline);
      if (deadline.getTime() <= c.now || deadline.getTime() > c.now + 14 * 86_400_000 || i.query.from === i.query.to) throw new AppError('invalid');
      const p = await quotePromise(c.db, { companyId: 'public', originPointId: i.query.from, destinationPointId: i.query.to, readyAt: new Date(c.now), deadline, size: i.query.size, mode: i.query.mode, weightG: 1000, declaredValue: 50_000, cod: 0 }, c.now);
      // The number of people travelling between two places is not public.
      return p.kind === 'none' ? { kind: p.kind } : { kind: p.kind, arrivesBy: new Date(p.arrivesBy) };
    } }),
  endpoint({ method: 'GET', path: '/track/{code}', tag: 'Tracking', summary: 'Public tracking: status, window and point only', access: 'public', params: z.object({ code: z.string().regex(/^[2-9A-Za-z]{12}$/) }),
    handler: async (c, i) => {
      await hit(c.db, `track:${c.ip}`, 60, 60_000, c.now);
      const { companyId, ...t } = await track(c.db, i.params.code);
      const [b] = await c.db.select({ name: companyBranding.displayName, color: companyBranding.color, logo: companyBranding.logoKey, companyId: companyBranding.companyId, messageAr: companyBranding.messageAr, messageEn: companyBranding.messageEn }).from(companyBranding).where(eq(companyBranding.companyId, companyId));
      return { ...t, brand: b ? (allows(await planOf(c.db, companyId, c.now), 'branding') ? { name: b.name, color: b.color, messageAr: b.messageAr, messageEn: b.messageEn, logoUrl: b.logo ? `/api/logo/${b.companyId}` : null }
        // The buyer always sees who the parcel is from; colours, logo and message come with the plan.
        : { name: b.name, color: null, messageAr: null, messageEn: null, logoUrl: null }) : null };
    } }),
  endpoint({ method: 'POST', path: '/leads', tag: 'Contact', summary: 'Send an enquiry or join the newsletter', access: 'public',
    body: z.object({ kind: z.enum(['contact', 'newsletter', 'enterprise', 'carrier', 'point']), name: z.string().trim().max(80).optional(), email: z.email().max(160).optional(), phone: z.string().max(25).optional(),
      message: z.string().trim().max(3000).optional(), locale: z.enum(['ar', 'en']), website: z.string().max(0).optional() }).refine((l) => l.email || l.phone, { path: ['email'], message: 'contact_required' }),
    handler: async (c, i) => {
      await hit(c.db, `lead:${c.ip}`, 5, 600_000, c.now);
      const { kind, name, email, message, locale, phone } = i.body, rest = { kind, name, email, message, locale };
      const normal = phone ? toE164(phone, 'EG') ?? toE164(phone, 'SA') ?? toE164(phone, 'AE') : null;
      if (phone && !normal) throw new AppError('invalid', { field: 'phone' });
      if (rest.kind === 'newsletter' && rest.email) {
        const [old] = await c.db.select({ id: leads.id }).from(leads).where(and(eq(leads.kind, 'newsletter'), eq(leads.email, rest.email))).limit(1);
        if (old) return { ok: true };
      }
      await c.db.insert(leads).values({ ...rest, phone: normal });
      return { ok: true };
    } }),
];
