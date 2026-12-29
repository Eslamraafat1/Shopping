import { createSign } from 'node:crypto';
import { z } from 'zod';
import { call, need, ProviderError } from './http';

/** The key file from Firebase: Project settings, Service accounts, Generate new private key. As it is, or in base64. */
const account = z.object({ project_id: z.string().min(1), client_email: z.string().min(3), private_key: z.string().includes('PRIVATE KEY') });
export function serviceAccount(): z.infer<typeof account> {
  const [raw] = need('Firebase', 'FIREBASE_SERVICE_ACCOUNT');
  try { return account.parse(JSON.parse(raw!.trimStart().startsWith('{') ? raw! : Buffer.from(raw!, 'base64').toString('utf8'))); }
  // The error of a parser may quote the key, so it is not passed on.
  catch { throw new Error('FIREBASE_SERVICE_ACCOUNT is not a Firebase service account file'); }
}
const part = (x: object): string => Buffer.from(JSON.stringify(x)).toString('base64url');
let pass: { token: string; key: string; until: number } | null = null;
/** A signed note from the service account, exchanged for a pass that lasts an hour. */
async function access(now = Date.now()): Promise<string> {
  const a = serviceAccount(), key = `${a.client_email} ${a.project_id}`;
  if (pass && pass.key === key && pass.until > now) return pass.token;
  const iat = Math.floor(now / 1000), aud = 'https://oauth2.googleapis.com/token', body = `${part({ alg: 'RS256', typ: 'JWT' })}.${part({ iss: a.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud, iat, exp: iat + 3600 })}`;
  const assertion = `${body}.${createSign('RSA-SHA256').update(body).sign(a.private_key, 'base64url')}`;
  const r = z.object({ access_token: z.string(), expires_in: z.number() }).parse(await call('Google', process.env.FIREBASE_TOKEN_URL ?? aud, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }) }, 2));
  pass = { token: r.access_token, key, until: now + (r.expires_in - 120) * 1000 };
  return pass.token;
}
export interface PhonePush { token: string; title: string; body: string; data: Record<string, string | number> }
/** Data only: expo-notifications draws the notice itself, and gives `body` back to the app when it is pressed. */
export const phoneMessage = (m: PhonePush) => ({ token: m.token, data: { title: m.title, message: m.body, body: JSON.stringify(m.data), channelId: 'default' }, android: { priority: 'HIGH' as const, ttl: '86400s' } });

/** Firebase Cloud Messaging, one request for each phone, twenty at a time. A phone that is gone is reported and one failure never stops the others. */
export async function sendToPhones(messages: PhonePush[]): Promise<{ dead: string[] }> {
  if (messages.length === 0) return { dead: [] };
  const token = await access(), url = `${process.env.FIREBASE_API_BASE ?? 'https://fcm.googleapis.com'}/v1/projects/${serviceAccount().project_id}/messages:send`, dead: string[] = [], failed: Error[] = [], left = [...messages];
  await Promise.all(Array.from({ length: Math.min(20, left.length) }, async () => {
    for (let m = left.shift(); m; m = left.shift()) {
      try { await call('Firebase', url, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ message: phoneMessage(m) }) }, 2); }
      // 404 is UNREGISTERED: the app was removed, or its data was cleared.
      catch (e) { if (e instanceof ProviderError && e.status === 404) dead.push(m.token); else failed.push(e as Error); }
    }
  }));
  if (failed.length === messages.length) throw failed[0]!;
  if (failed.length > 0) console.error(`[push] ${failed.length} of ${messages.length} did not go: ${failed[0]!.message}`);
  return { dead };
}
