import sharp from 'sharp';
import { and, desc, eq, inArray } from 'drizzle-orm';
import type { Database } from '@/db/client';
import { commuters, companyBranding, custodyRecords, seals, shipmentLegs } from '@/db/schema';
import { requireCommuter, requireCompany, type Actor } from './actor';
import { store } from './adapters/storage';
import { requireOwner } from './company';
import { seal, unsealBytes } from './crypto';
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
// ---------- a commuter's own photo ----------
/** Adding a photo is the consent; taking it away withdraws it. It is not the verification photo, which only reviewers see. */
export async function saveFace(db: Database, actor: Actor, image: string | null): Promise<{ hasPhoto: boolean }> {
  const id = requireCommuter(actor), key = image === null ? null : `face/${crypto.randomUUID()}`;
  if (image !== null && key) await store().put(key, Buffer.from(seal(await cleanImage(image, 600), `face:${key}`)));
  const [old] = await db.select({ key: commuters.photoKey }).from(commuters).where(eq(commuters.id, id));
  await db.update(commuters).set({ photoKey: key }).where(eq(commuters.id, id));
  if (old?.key) await store().remove(old.key);
  return { hasPhoto: key !== null };
}
async function openFace(key: string | null | undefined): Promise<Buffer> {
  const file = key ? await store().get(key) : null;
  if (!key || !file) throw new AppError('not_found');
  return unsealBytes(file.toString(), `face:${key}`);
}
export async function myFace(db: Database, actor: Actor): Promise<Buffer> {
  const [c] = await db.select({ key: commuters.photoKey }).from(commuters).where(eq(commuters.id, requireCommuter(actor)));
  return openFace(c?.key);
}
/** The company sees who is coming for its parcel, and only until they have finished with it. */
export async function carrierFace(db: Database, actor: Actor, shipmentId: string, position: number): Promise<Buffer> {
  const s = await getShipment(db, actor, shipmentId);
  requireCompany(actor, s.companyId);
  const [c] = await db.select({ key: commuters.photoKey }).from(shipmentLegs).innerJoin(commuters, eq(commuters.id, shipmentLegs.commuterId))
    .where(and(eq(shipmentLegs.shipmentId, shipmentId), eq(shipmentLegs.position, position), inArray(shipmentLegs.status, ['accepted', 'carrying'])));
  return openFace(c?.key);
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
