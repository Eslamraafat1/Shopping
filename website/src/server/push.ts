import { eq, inArray } from 'drizzle-orm';
import type { Database } from '@/db/client';
import { companyBranding, notifications, pushTokens, users } from '@/db/schema';
import { sendPush, sendWhatsApp, type Push } from './adapters/messaging';
import { duePushes } from './people';

const texts: Record<string, { ar: [string, string]; en: [string, string] }> = {
  offer: { ar: ['فيه طرد على سكتك', 'شوفه براحتك. لو مش مناسب، سيبه.'], en: ['A parcel fits your trip', 'Look when you like. Skip it if it does not suit you.'] },
  trust_lowered: { ar: ['نقط ثقتك نقصت', 'افتح التطبيق وشوف السبب. تقدر تعترض عليه.'], en: ['Your trust points went down', 'Open the app to see why. You can appeal.'] },
  plan_ended: { ar: ['باقتك خلصت', 'طرودك مكمّلة. جدّد عشان ترجع مميزات الباقة.'], en: ['Your plan has ended', 'Your parcels carry on. Renew to get the plan’s features back.'] },
  seals_issued: { ar: ['أرقام أختامك جاهزة', 'هتلاقيها في لوحة شركتك.'], en: ['Your seal numbers are ready', 'You will find them in your company panel.'] },
  seals_declined: { ar: ['ردّينا على طلب الأختام', 'كلّم الدعم لو محتاج تفاصيل.'], en: ['We answered your seal request', 'Write to support if you need the details.'] },
  message: { ar: ['رسالة جديدة', 'افتح التطبيق عشان تقراها.'], en: ['New message', 'Open the app to read it.'] },
  verification_verified: { ar: ['حسابك اتوثّق', 'تقدر تبدأ من مشوارك الجاي.'], en: ['You are verified', 'You can start with your next trip.'] },
  verification_rejected: { ar: ['محتاجين صورة أوضح', 'افتح التطبيق وشوف المطلوب.'], en: ['We need a clearer photo', 'Open the app to see what is missing.'] },
  appeal_accepted: { ar: ['اعتراضك اتقبل', 'مستواك رجع زي ما كان.'], en: ['Your appeal was accepted', 'Your level is back.'] },
  appeal_declined: { ar: ['ردّينا على اعتراضك', 'افتح التطبيق وشوف السبب.'], en: ['We answered your appeal', 'Open the app to see why.'] },
};
/** The lock screen shows no names, places or amounts. */
export async function pushDue(db: Database, now = Date.now()): Promise<{ sent: number; removed: number }> {
  const due = (await duePushes(db, now)).filter((n) => texts[n.kind]);
  if (due.length === 0) return { sent: 0, removed: 0 };
  // Claimed first: if the provider fails, one push is lost, never sent twice.
  await db.update(notifications).set({ pushedAt: new Date(now) }).where(inArray(notifications.id, due.map((d) => d.id)));
  const ids = [...new Set(due.map((d) => d.userId))];
  const [tokens, people] = await Promise.all([db.select().from(pushTokens).where(inArray(pushTokens.userId, ids)), db.select({ id: users.id, locale: users.locale }).from(users).where(inArray(users.id, ids))]);
  const out: Push[] = due.flatMap((d) => { const [title, body] = texts[d.kind]![people.find((p) => p.id === d.userId)?.locale ?? 'ar']; return tokens.filter((t) => t.userId === d.userId).map((t) => ({ token: t.token, title, body, data: { ...d.data, kind: d.kind } })); });
  const { dead } = await sendPush(out);
  if (dead.length > 0) await db.delete(pushTokens).where(inArray(pushTokens.token, dead));
  return { sent: out.length - dead.length, removed: dead.length };
}

/** The buyer hears from the shop they bought from, with a link and nothing private. */
export async function tellRecipient(db: Database, m: { to: string; name: string; code: string; companyId: string; locale: 'ar' | 'en' }): Promise<void> {
  const [b] = await db.select({ name: companyBranding.displayName }).from(companyBranding).where(eq(companyBranding.companyId, m.companyId));
  await sendWhatsApp(m.to, 'order_confirmed', m.locale, [m.name, b?.name ?? '', `${process.env.APP_URL ?? 'http://localhost:4310'}/${m.locale}/track/${m.code}`]);
}
