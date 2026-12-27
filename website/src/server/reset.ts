import { and, count, eq, gt, like } from 'drizzle-orm';
import { brand } from '@/config/brand';
import type { Database } from '@/db/client';
import { verifications } from '@/db/schema';
import { sendEmail } from './adapters/messaging';

const HOURLY = 3;
type Someone = { id: string; email: string; locale?: string | null };

export function resetEmail(locale: 'ar' | 'en', link: string): { subject: string; text: string; html: string } {
  const ar = locale === 'ar';
  const subject = ar ? `كلمة سر جديدة على ${brand.name.ar}` : `A new password for ${brand.name.en}`;
  const before = ar ? 'طلبت تغيّر كلمة السر. افتح اللينك واختار واحدة جديدة. اللينك شغال نص ساعة ومرة واحدة بس.' : 'You asked to change your password. Open the link and choose a new one. It works once, for half an hour.';
  const after = ar ? 'لو مش إنت اللي طلبت، سيب الرسالة دي. محدش هيقدر يغيّر حاجة من غيرها.' : 'If this was not you, ignore this message. Nothing changes without the link.';
  const html = `<!doctype html><html lang="${locale}" dir="${ar ? 'rtl' : 'ltr'}"><body style="font:18px/1.7 Tahoma,Arial,sans-serif;color:#2b0f25;background:#fff8ea;padding:32px"><p>${before}</p><p><a href="${link}" style="display:inline-block;padding:12px 28px;background:#ffa91f;color:#2b0f25;font-weight:bold;text-decoration:none">${ar ? 'اختار كلمة سر جديدة' : 'Choose a new password'}</a></p><p>${after}</p></body></html>`;
  return { subject, text: `${before}\n\n${link}\n\n${after}`, html };
}

/** At most three links an hour for one account, whoever is asking. Accounts made with a phone number have no mailbox. */
export async function sendResetLink(db: Database, user: Someone, token: string, origin: string): Promise<boolean> {
  if (user.email.endsWith('.invalid')) return false;
  const since = new Date(Date.now() - 3_600_000);
  const [asked] = await db.select({ n: count() }).from(verifications).where(and(eq(verifications.value, user.id), like(verifications.identifier, 'reset-password:%'), gt(verifications.createdAt, since)));
  if ((asked?.n ?? 0) > HOURLY) return false;
  const locale = user.locale === 'en' ? 'en' : 'ar', { subject, text, html } = resetEmail(locale, `${origin}/${locale}/sign-in?reset=${encodeURIComponent(token)}`);
  await sendEmail(user.email, subject, html, text);
  return true;
}
