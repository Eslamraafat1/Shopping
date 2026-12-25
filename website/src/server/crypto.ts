import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

const DEV_SECRET = 'belmarra-development-secret-not-for-production';
function secret(): string {
  const value = process.env.APP_SECRET;
  if (value && value.length >= 32) return value;
  if (process.env.NODE_ENV === 'production') throw new Error('APP_SECRET must be set to at least 32 characters in production');
  return DEV_SECRET;
}
const keys = new Map<string, Buffer>();
function key(purpose: string): Buffer {
  const master = secret();
  const name = `${purpose}\0${master}`;
  let k = keys.get(name);
  if (!k) keys.set(name, (k = Buffer.from(hkdfSync('sha256', master, 'belmarra', purpose, 32))));
  return k;
}

/** AES-256-GCM. The context is authenticated, so a cipher cannot be moved to another record. */
export function seal(plain: string | Uint8Array, context: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key('encryption'), iv).setAAD(Buffer.from(context));
  const body = Buffer.concat([c.update(plain), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString('base64url');
}
export function unsealBytes(cipher: string, context: string): Buffer {
  const raw = Buffer.from(cipher, 'base64url');
  const d = createDecipheriv('aes-256-gcm', key('encryption'), raw.subarray(0, 12)).setAAD(Buffer.from(context));
  d.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([d.update(raw.subarray(28)), d.final()]);
}
export const unseal = (cipher: string, context: string): string => unsealBytes(cipher, context).toString('utf8');

/** Keyed hash, for looking up phones and tokens without storing them. */
export const fingerprint = (value: string, purpose: string): string => createHmac('sha256', key(`hash:${purpose}`)).update(value).digest('hex');
export const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex');
export function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
}

const alphabet = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
export const randomCode = (length: number): string => Array.from({ length }, () => alphabet[randomInt(alphabet.length)]).join('');
export const randomDigits = (length: number): string => Array.from({ length }, () => randomInt(10)).join('');
export const randomToken = (): string => randomBytes(32).toString('base64url');
/** A stable six-digit code for one step of one parcel's journey. */
export function stepCode(shipmentId: string, position: number): string {
  const n = createHmac('sha256', key('step-code')).update(`${shipmentId}:${position}`).digest().readUInt32BE(0);
  return String(n % 1_000_000).padStart(6, '0');
}
/** Sessions are signed with a key of their own, derived from the one secret the owner sets. */
export const authSecret = (): string => key('auth').toString('base64url');
