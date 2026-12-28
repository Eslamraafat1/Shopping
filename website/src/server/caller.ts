import { AppError } from './errors';

/**
 * The caller's address as our own proxy saw it. Anyone can send an x-forwarded-for header, and each proxy adds
 * to its end, so only the last TRUSTED_PROXIES entries mean anything. Vercel, or one Caddy or Nginx, is 1.
 */
export function callerIp(headers: Headers): string {
  const list = (headers.get('x-forwarded-for') ?? '').split(',').map((x) => x.trim()).filter(Boolean), hops = Math.max(1, Number(process.env.TRUSTED_PROXIES) || 1);
  return list[Math.max(0, list.length - hops)] ?? 'local';
}
/** The same request, with only the address our proxy saw. Built field by field: Next's own request class cannot be copied by the standard one. */
export function asProxySaw(request: Request): Request {
  if (!request.headers.has('x-forwarded-for')) return request;
  const headers = new Headers(request.headers);
  headers.set('x-forwarded-for', callerIp(headers));
  return new Request(request.url, { method: request.method, headers, signal: request.signal, ...(request.body ? { body: request.body, duplex: 'half' } : {}) } as RequestInit);
}
/** Reads a body and stops as soon as it is over the limit, whatever its length header says. */
export async function readText(request: Request, max: number): Promise<string> {
  const tooLarge = () => new AppError('invalid', { reason: 'too_large' });
  if (Number(request.headers.get('content-length') ?? 0) > max) throw tooLarge();
  if (!request.body) return '';
  const reader = request.body.getReader(), decoder = new TextDecoder(); let size = 0, text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > max) { void reader.cancel().catch(() => undefined); throw tooLarge(); }
    text += decoder.decode(value, { stream: true });
  }
}
