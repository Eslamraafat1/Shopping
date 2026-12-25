import { createHash, createHmac } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { need } from './http';

export type FileStore = { put: (key: string, data: Uint8Array) => Promise<void>; get: (key: string) => Promise<Buffer | null>; remove: (key: string) => Promise<void> };

const root = (): string => resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? '.uploads');
const checkKey = (key: string): string => { if (!/^[\w/.-]+$/.test(key) || key.includes('..')) throw new Error('Invalid storage key'); return key; };
function pathOf(key: string): string {
  const path = resolve(root(), checkKey(key));
  if (!path.startsWith(root() + sep)) throw new Error('Invalid storage key');
  return path;
}
/** Private files on the server's own disk, outside `public`. */
const disk: FileStore = {
  async put(key, data) { const p = pathOf(key); await mkdir(dirname(p), { recursive: true }); await writeFile(p, data); },
  async get(key) { try { return await readFile(pathOf(key)); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e; } },
  async remove(key) { await rm(pathOf(key), { force: true }); },
};

const sha = (d: string | Uint8Array): string => createHash('sha256').update(d).digest('hex');
const mac = (k: string | Buffer, d: string): Buffer => createHmac('sha256', k).update(d).digest();
/** AWS Signature Version 4, for any S3-compatible bucket: AWS, Cloudflare R2, MinIO. */
export function signS3(method: string, url: URL, body: Uint8Array, k: { id: string; secret: string; region: string }, now = new Date()): Record<string, string> {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, ''), day = stamp.slice(0, 8), hash = sha(body);
  const scope = `${day}/${k.region}/s3/aws4_request`, signed = 'host;x-amz-content-sha256;x-amz-date';
  const request = [method, url.pathname, '', `host:${url.host}\nx-amz-content-sha256:${hash}\nx-amz-date:${stamp}\n`, signed, hash].join('\n');
  const signing = mac(mac(mac(mac(`AWS4${k.secret}`, day), k.region), 's3'), 'aws4_request');
  const signature = createHmac('sha256', signing).update(['AWS4-HMAC-SHA256', stamp, scope, sha(request)].join('\n')).digest('hex');
  return { 'x-amz-date': stamp, 'x-amz-content-sha256': hash, authorization: `AWS4-HMAC-SHA256 Credential=${k.id}/${scope}, SignedHeaders=${signed}, Signature=${signature}` };
}
async function s3(method: 'PUT' | 'GET' | 'DELETE', key: string, body: Uint8Array = new Uint8Array()): Promise<Response> {
  const [endpoint, bucket, id, secret] = need('S3 storage', 'S3_ENDPOINT', 'S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY');
  const url = new URL(`${endpoint}/${bucket}/${checkKey(key)}`);
  const res = await fetch(url, { method, headers: signS3(method, url, body, { id: id!, secret: secret!, region: process.env.S3_REGION ?? 'auto' }), ...(method === 'PUT' ? { body: new Uint8Array(body) } : {}), signal: AbortSignal.timeout(20_000) });
  if (!res.ok && !(res.status === 404 && method !== 'PUT')) throw new Error(`S3 storage answered ${res.status}`);
  return res;
}
const bucket: FileStore = {
  async put(key, data) { await s3('PUT', key, data); },
  async get(key) { const r = await s3('GET', key); return r.status === 404 ? null : Buffer.from(await r.arrayBuffer()); },
  async remove(key) { await s3('DELETE', key); },
};
let override: FileStore | null = null;
export const setStore = (s: FileStore | null): void => { override = s; };
export const store = (): FileStore => override ?? (process.env.STORAGE_DRIVER === 's3' ? bucket : disk);
