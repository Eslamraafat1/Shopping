'use client';
/** A full page load, on purpose: the site and the portals have different security policies and root layouts. */
export function leave(path: string): void {
  window.location.assign(path);
}
export async function authCall<T = unknown>(path: string, body: unknown): Promise<{ ok: true; data: T } | { ok: false; status: number; code: string }> {
  try {
    const r = await fetch(`/api/auth/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const data = await r.json().catch(() => null) as T & { code?: string };
    return r.ok ? { ok: true, data } : { ok: false, status: r.status, code: data?.code ?? '' };
  } catch { return { ok: false, status: 0, code: 'offline' }; }
}
