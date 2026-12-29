import { z } from 'zod';
import { brand } from '@/config/brand';
import { sendToPhones } from './firebase';
import { call, isProduction, need } from './http';

const quiet = (what: string, detail: string): void => {
  if (isProduction()) throw new Error(`The console ${what} driver refuses to run in production`);
  console.info(`[${what}] ${detail}`);
};

/** WhatsApp Cloud API. Business-initiated messages must use an approved template. */
export async function sendWhatsApp(to: string, template: string, locale: 'ar' | 'en', values: string[]): Promise<void> {
  if (process.env.WHATSAPP_DRIVER !== 'cloud') return quiet('whatsapp', `${template} to ${to}: ${values.join(' / ')}`);
  const [token, phoneId] = need('WhatsApp', 'WHATSAPP_ACCESS_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID');
  await call('WhatsApp', `${process.env.WHATSAPP_API_BASE ?? 'https://graph.facebook.com'}/${process.env.WHATSAPP_API_VERSION ?? 'v27.0'}/${phoneId}/messages`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', to, type: 'template', template: { name: template, language: { code: locale }, components: [{ type: 'body', parameters: values.map((text) => ({ type: 'text', text })) }] } }) });
}

/** Resend HTTP API. */
export async function sendEmail(to: string, subject: string, html: string, text: string): Promise<void> {
  if (process.env.EMAIL_DRIVER !== 'resend') return quiet('email', `to ${to}: ${subject}\n${text}`);
  const [key, from] = need('Resend', 'RESEND_API_KEY', 'EMAIL_FROM');
  await call('Resend', `${process.env.RESEND_API_BASE ?? 'https://api.resend.com'}/emails`, { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify({ from, to: [to], subject, html, text }) }, 1);
}

/** Calls one side, then connects the other. Both see our number and never each other's. */
export async function connectCall(first: string, second: string): Promise<void> {
  if (process.env.CALL_DRIVER !== 'twilio') return quiet('call', `connect ${first} and ${second} through ${brand.name.en}`);
  const [sid, token, from] = need('Twilio', 'TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_CALLER_ID');
  if (![first, second].every((n) => /^\+\d{8,15}$/.test(n))) throw new Error('Phone numbers must be in E.164 form');
  await call('Twilio', `${process.env.TWILIO_API_BASE ?? 'https://api.twilio.com'}/2010-04-01/Accounts/${sid}/Calls.json`, { method: 'POST', headers: { authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ To: first, From: from!, Twiml: `<Response><Dial callerId="${from}" timeLimit="300"><Number>${second}</Number></Dial></Response>` }) });
}

export type Push = { token: string; title: string; body: string; data: Record<string, string | number> };
/**
 * `firebase`: Android phones straight through Firebase; a token made by Expo (iPhone) still goes to Expo.
 * `expo`: everything through the Expo push service, 100 at a time.
 * Returns the tokens that no longer exist, so they can be removed.
 */
export async function sendPush(messages: Push[]): Promise<{ dead: string[] }> {
  if (messages.length === 0) return { dead: [] };
  if (process.env.PUSH_DRIVER === 'firebase') {
    const byExpo = (m: Push): boolean => m.token.startsWith('Expo'), sent = await Promise.allSettled([sendToPhones(messages.filter((m) => !byExpo(m))), sendExpo(messages.filter(byExpo))]);
    for (const s of sent) if (s.status === 'rejected') { if (messages.every(byExpo) || !messages.some(byExpo)) throw s.reason; console.error(`[push] ${(s.reason as Error).message}`); }
    return { dead: sent.flatMap((s) => (s.status === 'fulfilled' ? s.value.dead : [])) };
  }
  if (process.env.PUSH_DRIVER !== 'expo') { for (const m of messages) quiet('push', `${m.title}: ${m.body}`); return { dead: [] }; }
  return sendExpo(messages);
}
async function sendExpo(messages: Push[]): Promise<{ dead: string[] }> {
  const ticket = z.object({ data: z.array(z.object({ status: z.enum(['ok', 'error']), details: z.object({ error: z.string().optional() }).optional() })) });
  const dead: string[] = [];
  for (let i = 0; i < messages.length; i += 100) {
    const part = messages.slice(i, i + 100);
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (process.env.EXPO_ACCESS_TOKEN) headers.authorization = `Bearer ${process.env.EXPO_ACCESS_TOKEN}`;
    const r = ticket.parse(await call('Expo', `${process.env.EXPO_PUSH_BASE ?? 'https://exp.host'}/--/api/v2/push/send`, { method: 'POST', headers, body: JSON.stringify(part.map((m) => ({ to: m.token, title: m.title, body: m.body, data: m.data, sound: 'default' }))) }, 2));
    r.data.forEach((t, k) => { if (t.details?.error === 'DeviceNotRegistered') dead.push(part[k]!.token); });
  }
  return { dead };
}
