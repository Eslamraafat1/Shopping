import { and, eq, gt, lt, sql } from 'drizzle-orm';
import type { Database } from '@/db/client';
import { otpCodes } from '@/db/schema';
import { brand } from '@/config/brand';
import { fingerprint, randomDigits, safeEqual } from './crypto';
import { hit } from './rate-limit';
import { sms } from './adapters/sms';

const LIFE_MS = 5 * 60_000;
const MAX_ATTEMPTS = 5;
type Purpose = 'sign-in' | 'reset';
const keyOf = (phone: string, purpose: Purpose): string => fingerprint(`${purpose}:${phone}`, 'otp-key');
const hashOf = (phone: string, purpose: Purpose, code: string): string => fingerprint(`${purpose}:${phone}:${code}`, 'otp-code');

/** At most one message a minute and five an hour for each number. */
export async function sendOtp(db: Database, phone: string, purpose: Purpose, now = Date.now(), send = sms().send): Promise<void> {
  const key = keyOf(phone, purpose);
  await hit(db, `otp-minute:${key}`, 1, 60_000, now);
  await hit(db, `otp-hour:${key}`, 5, 3_600_000, now);
  const code = randomDigits(6);
  const row = { codeHash: hashOf(phone, purpose, code), attempts: 0, expiresAt: new Date(now + LIFE_MS) };
  await db.insert(otpCodes).values({ key, ...row }).onConflictDoUpdate({ target: otpCodes.key, set: row });
  await send(phone, `${code} هو كود ${brand.name.ar}. ما تديهوش لحد.\n${code} is your ${brand.name.en} code. Do not share it.`);
}

/** The attempt is counted before the comparison, so parallel guesses cannot slip past the limit. */
export async function verifyOtp(db: Database, phone: string, purpose: Purpose, code: string, now = Date.now()): Promise<boolean> {
  const key = keyOf(phone, purpose);
  const [row] = await db.update(otpCodes).set({ attempts: sql`${otpCodes.attempts} + 1` })
    .where(and(eq(otpCodes.key, key), lt(otpCodes.attempts, MAX_ATTEMPTS), gt(otpCodes.expiresAt, new Date(now)))).returning();
  if (!row || !safeEqual(row.codeHash, hashOf(phone, purpose, code))) return false;
  const spent = await db.delete(otpCodes).where(and(eq(otpCodes.key, key), eq(otpCodes.codeHash, row.codeHash))).returning({ key: otpCodes.key });
  return spent.length === 1;
}
