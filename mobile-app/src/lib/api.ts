import type { Locale } from '@/config/brand';
import { explainError } from './labels';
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
/** What went wrong and what to do about it, said to a person. The website says it in the same words. */
export const errorText = (e: unknown, l: Locale): string => (e instanceof ApiError ? explainError(e.code, e.details, l) : explainError('internal', null, l));
