import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { phoneNumber } from 'better-auth/plugins/phone-number';
import { expo } from '@better-auth/expo';
import { brand } from '@/config/brand';
import { getDb, type Database } from '@/db/client';
import * as schema from '@/db/schema';
import { toE164 } from '@/engines/phone';
import { authSecret, fingerprint } from './crypto';
import { sendOtp, verifyOtp } from './otp';
import { sendResetLink } from './reset';

const origin = (): string => process.env.APP_URL ?? 'http://localhost:4310';
/** Phone-only accounts need a unique address; the domain is reserved and can never receive mail. */
const placeholderEmail = (phone: string): string => `${fingerprint(phone, 'email').slice(0, 24)}@phone.invalid`;

export function createAuth(db: Database) {
  return betterAuth({
    appName: brand.name.en,
    baseURL: origin(),
    basePath: '/api/auth',
    secret: authSecret(),
    database: drizzleAdapter(db, { provider: 'pg', schema, usePlural: true }),
    trustedOrigins: [origin(), `${brand.appScheme}://`, ...(process.env.NODE_ENV === 'production' ? [] : ['exp://', 'exp://**'])],
    emailAndPassword: {
      enabled: true, minPasswordLength: 10, maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 60 * 30, revokeSessionsOnPasswordReset: true,
      // Not awaited: the answer takes the same time whether or not the address has an account.
      sendResetPassword: async ({ user, token }) => { void sendResetLink(db, user, token, origin()).catch((e: unknown) => console.error('[reset] the email was not sent', e instanceof Error ? e.message : e)); },
    },
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    rateLimit: { enabled: process.env.NODE_ENV === 'production', window: 60, max: 60 },
    user: {
      additionalFields: {
        locale: { type: 'string', required: false, defaultValue: 'ar', input: true },
        // Never settable by the person signing up.
        staffRole: { type: 'string', required: false, input: false },
      },
    },
    advanced: { database: { generateId: () => crypto.randomUUID() } },
    plugins: [
      expo(),
      phoneNumber({
        phoneNumberValidator: (p) => Object.keys(brand.countries).some((c) => toE164(p, c) === p),
        // The plugin would store its own code in plain text. Ours is issued, hashed and checked in otp.ts,
        // so the plugin's row holds a number that opens nothing.
        sendOTP: ({ phoneNumber: phone }) => sendOtp(db, phone, 'sign-in'),
        sendPasswordResetOTP: ({ phoneNumber: phone }) => sendOtp(db, phone, 'reset'),
        verifyOTP: async ({ phoneNumber: phone, code }, ctx) => verifyOtp(db, phone, ctx?.path?.includes('reset') ? 'reset' : 'sign-in', code),
        signUpOnVerification: { getTempEmail: placeholderEmail, getTempName: () => brand.name.en },
      }),
    ],
  });
}
export type Auth = ReturnType<typeof createAuth>;

const store = globalThis as unknown as { __belmarraAuth?: Promise<Auth> };
export const getAuth = (): Promise<Auth> => (store.__belmarraAuth ??= getDb().then(createAuth));
