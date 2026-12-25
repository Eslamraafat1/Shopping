import sharp from 'sharp';
import { and, desc, eq } from 'drizzle-orm';
import type { Database } from '@/db/client';
import { companyBranding, custodyRecords, seals } from '@/db/schema';
import type { Actor } from './actor';
import { store } from './adapters/storage';
import { requireOwner } from './company';
import { AppError } from './errors';
import { getShipment } from './shipments';
import { cleanImage } from './uploads';

const ownerOf = (a: Actor): string => (a.kind === 'user' ? a.userId : a.kind === 'api_key' ? a.companyId : 'system');
/** A parcel photo, private to the parcel's journey. The key is given to the seal or handover step. */
export async function savePhoto(actor: Actor, image: string): Promise<{ key: string }> {
  const key = `photo/${ownerOf(actor)}/${crypto.randomUUID()}`;
  await store().put(key, await cleanImage(image, 1400));
  return { key };
}
export async function requirePhoto(key: string, actor: Actor): Promise<void> {
  if (!key.startsWith(`photo/${ownerOf(actor)}/`) || !(await store().get(key))) throw new AppError('invalid', { field: 'photoKey' });
}
export async function sealPhoto(db: Database, actor: Actor, shipmentId: string): Promise<Buffer> {
  await getShipment(db, actor, shipmentId);
  const [s] = await db.select({ key: seals.photoKey }).from(seals).where(eq(seals.shipmentId, shipmentId)).orderBy(desc(seals.appliedAt)).limit(1);
  const file = s?.key ? await store().get(s.key) : null;
  if (!file) throw new AppError('not_found');
  return file;
}
export async function handoverPhoto(db: Database, actor: Actor, shipmentId: string, position: number): Promise<Buffer> {
  await getShipment(db, actor, shipmentId);
  const [r] = await db.select({ key: custodyRecords.photoKey }).from(custodyRecords).where(and(eq(custodyRecords.shipmentId, shipmentId), eq(custodyRecords.position, position)));
  const file = r?.key ? await store().get(r.key) : null;
  if (!file) throw new AppError('not_found');
  return file;
}
export async function saveLogo(db: Database, actor: Actor, companyId: string, image: string): Promise<{ ok: true }> {
  requireOwner(actor, companyId);
  let png: Buffer;
  try { png = await sharp(Buffer.from(image, 'base64'), { limitInputPixels: 30_000_000 }).resize(512, 512, { fit: 'inside', withoutEnlargement: true }).png().toBuffer(); } catch { throw new AppError('invalid', { reason: 'not_an_image' }); }
  const key = `logo/${companyId}/${crypto.randomUUID()}`;
  await store().put(key, png);
  const [old] = await db.select({ key: companyBranding.logoKey }).from(companyBranding).where(eq(companyBranding.companyId, companyId));
  const [done] = await db.update(companyBranding).set({ logoKey: key }).where(eq(companyBranding.companyId, companyId)).returning();
  if (!done) throw new AppError('conflict', { reason: 'name_first' });
  if (old?.key) await store().remove(old.key);
  return { ok: true };
}
/** A logo is public: it appears on the tracking page. */
export async function readLogo(db: Database, companyId: string): Promise<Buffer> {
  const [b] = await db.select({ key: companyBranding.logoKey }).from(companyBranding).where(eq(companyBranding.companyId, companyId));
  const file = b?.key ? await store().get(b.key) : null;
  if (!file) throw new AppError('not_found');
  return file;
}
