import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { eq, inArray } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { companies, partnerShops, points, users } from '@/db/schema';
import type { Locale } from '@/config/brand';
import { loadUserActor, type UserActor } from './actor';
import { getAuth } from './auth';

/** The signed-in person, or a trip to the sign-in page that comes back here. */
export async function requirePerson(locale: Locale, back: string): Promise<UserActor & { name: string }> {
  const session = await (await getAuth()).api.getSession({ headers: await headers() });
  if (!session) redirect(`/${locale}/sign-in?next=${encodeURIComponent(`/${locale}/${back}`)}`);
  const db = await getDb();
  const [actor, [u]] = await Promise.all([loadUserActor(db, session.user.id), db.select({ name: users.name }).from(users).where(eq(users.id, session.user.id))]);
  return { ...actor, name: u?.name ?? '' };
}
export async function currentCompany(actor: UserActor, kind: 'brand' | 'carrier', locale: Locale) {
  const mine = actor.companies.filter((c) => c.kind === kind);
  if (mine.length === 0) redirect(`/${locale}/sign-in?join=${kind === 'brand' ? 'company' : 'carrier'}`);
  const rows = await (await getDb()).select({ id: companies.id, name: companies.name, status: companies.status }).from(companies).where(inArray(companies.id, mine.map((c) => c.id)));
  const wanted = (await cookies()).get('bm_company')?.value;
  const one = rows.find((r) => r.id === wanted) ?? rows[0]!;
  return { ...one, role: mine.find((c) => c.id === one.id)!.role, all: rows };
}
export async function currentPoint(actor: UserActor, locale: Locale) {
  if (actor.pointIds.length === 0) redirect(`/${locale}/points`);
  const [p] = await (await getDb()).select({ id: points.id, ar: points.nameAr, en: points.nameEn, capacity: partnerShops.shelfCapacity }).from(points).innerJoin(partnerShops, eq(partnerShops.pointId, points.id)).where(inArray(points.id, actor.pointIds)).limit(1);
  return p!;
}
