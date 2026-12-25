'use client';
/** What JSON does to a server type: dates arrive as strings. */
export type Json<T> = T extends Date ? string : T extends (infer U)[] ? Json<U>[] : T extends object ? { [K in keyof T]: Json<T[K]> } : T;
export class ApiError extends Error {
  constructor(readonly code: string, readonly status: number, readonly details?: unknown) { super(code); this.name = 'ApiError'; }
}
export async function api<T>(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown, key?: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, { method, headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(key ? { 'idempotency-key': key } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  } catch { throw new ApiError('offline', 0); }
  const data = await res.json().catch(() => null) as { error?: { code: string; details?: unknown } } | null;
  if (!res.ok) throw new ApiError(data?.error?.code ?? 'internal', res.status, data?.error?.details);
  return data as T;
}
/** Shrinks a photo in the browser before upload and returns plain base64. */
export async function fileToBase64(file: File, max = 1600): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * k); canvas.height = Math.round(bitmap.height * k);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.85).split(',')[1]!;
}
