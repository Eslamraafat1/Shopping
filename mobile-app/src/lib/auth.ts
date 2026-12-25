import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import { Platform } from 'react-native';
import { brand } from '@/config/brand';
import { API_URL } from './env';
import { secure } from './storage';

const client = createAuthClient({ baseURL: API_URL, basePath: '/api/auth', plugins: [expoClient({ scheme: brand.appScheme, storagePrefix: brand.appScheme, storage: secure })] });

/** Null in a browser, which sends its own cookie. */
export const sessionCookie = async (): Promise<string | null> => (Platform.OS === 'web' ? null : (await client.getCookie()) || null);

export type AuthAnswer = { ok: true } | { ok: false; status: number; code: string };
async function ask(path: string, body: Record<string, unknown>): Promise<AuthAnswer> {
  try {
    const { error } = await client.$fetch<unknown>(path, { method: 'POST', body });
    return error ? { ok: false, status: error.status, code: String((error as { code?: string }).code ?? '') } : { ok: true };
  } catch { return { ok: false, status: 0, code: 'offline' }; }
}
export const auth = {
  signIn: (email: string, password: string) => ask('/sign-in/email', { email, password }),
  signUp: (name: string, email: string, password: string, locale: string) => ask('/sign-up/email', { name, email, password, locale }),
  sendCode: (phoneNumber: string) => ask('/phone-number/send-otp', { phoneNumber }),
  checkCode: (phoneNumber: string, code: string) => ask('/phone-number/verify', { phoneNumber, code }),
  setLocale: (locale: string) => ask('/update-user', { locale }),
  signOut: async (): Promise<void> => { await client.signOut().catch(() => undefined); },
};
