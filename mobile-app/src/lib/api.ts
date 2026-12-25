import type { Locale } from '@/config/brand';
import { errorLabel } from './labels';
import { sessionCookie } from './auth';
import { API_URL } from './env';

export class ApiError extends Error {
  constructor(readonly code: string, readonly status: number, readonly details?: unknown) { super(code); this.name = 'ApiError'; }
}
export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
const PATIENCE = 20_000;

export async function authHeaders(): Promise<Record<string, string>> {
  const cookie = await sessionCookie();
  return cookie ? { cookie } : {};
}
/** Status 0 means nothing came back: no network, or a tunnel. */
export async function api<R>(method: Method, path: string, body?: unknown, key?: string): Promise<R> {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), PATIENCE);
  let status = 0, data: unknown = null;
  try {
    const headers = { ...(await authHeaders()), ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(key ? { 'idempotency-key': key } : {}) };
    // The cookie is set by hand on a phone; "include" would let the system cookie jar fight with it.
    const res = await fetch(`${API_URL}/api/v1${path}`, { method, headers, signal: stop.signal, credentials: 'cookie' in headers ? 'omit' : 'same-origin', ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
    status = res.status;
    data = await res.json().catch(() => null);
  } catch { throw new ApiError('offline', 0); } finally { clearTimeout(timer); }
  if (status >= 200 && status < 300) return data as R;
  const e = (data as { error?: { code?: string; details?: unknown } } | null)?.error;
  throw new ApiError(e?.code ?? 'internal', status, e?.details);
}
const limits: Record<string, [string, string]> = {
  parcel_value: ['قيمة الطرد ده أكتر من حدّ مستواك.', 'This parcel is worth more than your level allows.'], parcel_count: ['معاك أقصى عدد طرود لمستواك.', 'You already carry the most your level allows.'],
  cash_limit: ['الكاش ده يعدّي حدّ مستواك.', 'This cash would go over your level’s limit.'], no_space: ['مفيش مكان كفاية في مشوارك ده.', 'There is no room left on this trip.'], balance: ['المبلغ أكبر من رصيدك.', 'That is more than your balance.'],
};
/** What went wrong, said to a person. */
export function errorText(e: unknown, l: Locale): string {
  const i = l === 'ar' ? 0 : 1;
  if (!(e instanceof ApiError)) return errorLabel('internal', l);
  const d = e.details as { limit?: string; reason?: string } | undefined;
  if (e.code === 'limit_reached' && d?.limit && limits[d.limit]) return limits[d.limit]![i];
  if (d?.reason === 'under_18') return ['لازم تكون ١٨ سنة أو أكتر.', 'You must be 18 or over.'][i]!;
  if (d?.reason === 'parcels_open') return ['معاك طرد لسه ماخلصش. سلّمه الأول.', 'You still have a parcel. Finish it first.'][i]!;
  if (d?.reason === 'balance_open') return ['لسه فيه فلوس في حسابك أو عليك. اقفلها الأول.', 'There is still money owed to or by you. Settle it first.'][i]!;
  if (d?.reason === 'parcel_on_trip') return ['فيه طرد على المشوار ده. سلّمه الأول.', 'There is a parcel on this trip. Deliver it first.'][i]!;
  if (d?.reason === 'no_phone') return ['ضيف رقم موبايلك لحسابك الأول عشان نوصّل المكالمة.', 'Add your phone number to your account first so we can connect the call.'][i]!;
  if (d?.reason === 'not_issued_to_company') return ['رقم الختم ده مش من أختامكم.', 'This seal number was not issued to you.'][i]!;
  return errorLabel(e.code, l) === e.code ? errorLabel('internal', l) : errorLabel(e.code, l);
}
