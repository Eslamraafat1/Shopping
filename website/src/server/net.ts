import { lookup as resolve } from 'node:dns';
import { lookup } from 'node:dns/promises';
import { request as http } from 'node:http';
import { request as https } from 'node:https';
import { isIP, type LookupFunction } from 'node:net';
import { AppError } from './errors';

const privateV4 = [/^0\./, /^10\./, /^127\./, /^169\.254\./, /^172\.(1[6-9]|2\d|3[01])\./, /^192\.168\./, /^192\.0\.0\./, /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./, /^198\.1[89]\./, /^(22[4-9]|2[3-5]\d)\./];
export function isPrivateAddress(ip: string): boolean {
  const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip)?.[1] ?? ip;
  if (isIP(v4) === 4) return privateV4.some((r) => r.test(v4));
  return /^(::1?$|::ffff:|64:ff9b:|f[cd]|fe[89ab]|ff|2001:db8:)/i.test(ip);
}

/** A company chooses this address, so it must not be able to reach our own network. */
export async function checkOutboundUrl(raw: string): Promise<URL> {
  let url: URL;
  try { url = new URL(raw); } catch { throw new AppError('invalid', { field: 'url' }); }
  const local = process.env.NODE_ENV !== 'production' && process.env.ALLOW_LOCAL_WEBHOOKS === '1' && url.hostname === '127.0.0.1';
  if (local) return url;
  if (url.protocol !== 'https:' || url.username || url.password) throw new AppError('invalid', { field: 'url', reason: 'https_only' });
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const found = isIP(host) ? [{ address: host }] : await lookup(host, { all: true }).catch(() => []);
  if (found.length === 0 || found.some((a) => isPrivateAddress(a.address))) throw new AppError('invalid', { field: 'url', reason: 'private_address' });
  return url;
}

/** Resolves and checks in one step, so the address that was checked is the address that is used. */
export const guardedLookup: LookupFunction = (hostname, options, done) => {
  resolve(hostname, { ...options, all: true }, (error, found) => {
    if (error) return done(error, '');
    const list = found as { address: string; family: number }[];
    if (list.length === 0 || list.some((a) => isPrivateAddress(a.address))) return done(new Error('Private address refused'), '');
    if (options.all) return done(null, list);
    return done(null, list[0]!.address, list[0]!.family);
  });
};

/** Posts to an address a company chose. Returns the status; redirects are not followed. */
export async function postOutbound(raw: string, body: string, headers: Record<string, string>, timeoutMs = 10_000): Promise<number> {
  const url = await checkOutboundUrl(raw);
  return new Promise((done, fail) => {
    const req = (url.protocol === 'https:' ? https : http)(url, { method: 'POST', headers: { ...headers, 'content-length': Buffer.byteLength(body) }, lookup: guardedLookup, signal: AbortSignal.timeout(timeoutMs) }, (res) => {
      res.destroy();
      done(res.statusCode ?? 0);
    });
    req.on('error', fail).end(body);
  });
}
