import { and, asc, desc, eq, inArray, lte, ne } from 'drizzle-orm';
import type { Database } from '@/db/client';
import { areas, auditLogs, commuters, companyDocuments, pickupAddresses, shipments } from '@/db/schema';
import { requireCommuter, requireCompany, requireStaff, type Actor } from './actor';
import { store } from './adapters/storage';
import { requireOwner } from './company';
import { seal, unseal, unsealBytes } from './crypto';
import { AppError } from './errors';
import { limits } from './limits';
import { requireUser } from './people';
import { cleanImage } from './uploads';

// ---------- a company's papers ----------
export const paperKinds = ['commercial_register', 'tax_card', 'owner_id', 'other'] as const;
type PaperKind = (typeof paperKinds)[number];
/** One picture of each kind waits for review. A new one replaces the old one, unless it was already accepted. */
export async function uploadPaper(db: Database, actor: Actor, companyId: string, kind: PaperKind, image: string, now = Date.now()) {
  requireOwner(actor, companyId);
  const data = await cleanImage(image), id = crypto.randomUUID(), key = `company/${id}`;
  await store().put(key, Buffer.from(seal(data, `company-paper:${id}`)));
  const old = await db.transaction(async (tx) => {
    const gone = await tx.delete(companyDocuments).where(and(eq(companyDocuments.companyId, companyId), eq(companyDocuments.kind, kind), ne(companyDocuments.status, 'accepted'))).returning();
    await tx.insert(companyDocuments).values({ id, companyId, kind, storageKey: key, deleteAfter: new Date(now + limits.identityDays() * 86_400_000) });
    return gone;
  });
  for (const o of old) await store().remove(o.storageKey);
  return { id, kind, status: 'pending' as const };
}
export async function listPapers(db: Database, actor: Actor, companyId: string) {
  requireOwner(actor, companyId);
  return db.select({ id: companyDocuments.id, kind: companyDocuments.kind, status: companyDocuments.status, createdAt: companyDocuments.createdAt }).from(companyDocuments).where(eq(companyDocuments.companyId, companyId)).orderBy(desc(companyDocuments.createdAt));
}
/** Every view is written to the audit log before the picture is released. */
export async function viewPaper(db: Database, actor: Actor, id: string): Promise<Buffer> {
  requireStaff(actor, 'support');
  const [d] = await db.select().from(companyDocuments).where(eq(companyDocuments.id, id));
  if (!d) throw new AppError('not_found');
  await db.insert(auditLogs).values({ actorId: requireUser(actor).userId, action: 'company_paper.viewed', targetKind: 'company_document', targetId: id, data: { companyId: d.companyId, kind: d.kind } });
  const file = await store().get(d.storageKey);
  if (!file) throw new AppError('not_found');
  return unsealBytes(file.toString(), `company-paper:${id}`);
}
/** Files first, then rows: a crash in between is finished by the next run. */
export async function deleteExpiredPapers(db: Database, now = Date.now()): Promise<number> {
  const old = await db.select().from(companyDocuments).where(lte(companyDocuments.deleteAfter, new Date(now))).limit(500);
  for (const d of old) await store().remove(d.storageKey);
  if (old.length > 0) await db.delete(companyDocuments).where(inArray(companyDocuments.id, old.map((d) => d.id)));
  return old.length;
}

// ---------- pickup addresses ----------
export async function listAddresses(db: Database, actor: Actor, companyId: string) {
  requireCompany(actor, companyId);
  if (actor.kind === 'api_key') throw new AppError('forbidden');
  const rows = await db.select().from(pickupAddresses).where(eq(pickupAddresses.companyId, companyId)).orderBy(asc(pickupAddresses.label));
  return rows.map((r) => ({ id: r.id, label: r.label, areaId: r.areaId, address: r.addressCipher ? unseal(r.addressCipher, `pickup:${r.id}`) : '' }));
}
export async function addAddress(db: Database, actor: Actor, companyId: string, i: { label: string; areaId: string; address: string }) {
  requireOwner(actor, companyId);
  const [a] = await db.select({ id: areas.id }).from(areas).where(eq(areas.id, i.areaId));
  if (!a) throw new AppError('invalid', { field: 'areaId' });
  const id = crypto.randomUUID();
  await db.insert(pickupAddresses).values({ id, companyId, label: i.label, areaId: i.areaId, addressCipher: seal(i.address, `pickup:${id}`) });
  return { id };
}
export async function removeAddress(db: Database, actor: Actor, companyId: string, id: string): Promise<void> {
  requireOwner(actor, companyId);
  // Somebody may already be on the way there.
  const [waiting] = await db.select({ id: shipments.id }).from(shipments).where(and(eq(shipments.pickupAddressId, id), eq(shipments.companyId, companyId), inArray(shipments.state, ['matching', 'matched', 'sealed']))).limit(1);
  if (waiting) throw new AppError('conflict', { reason: 'address_in_use' });
  const [gone] = await db.delete(pickupAddresses).where(and(eq(pickupAddresses.id, id), eq(pickupAddresses.companyId, companyId))).returning();
  if (!gone) throw new AppError('not_found');
}
/** Public points are the rule. A commuter may agree to collect from a company's address as well, and may change their mind. */
export async function setPublicPointsOnly(db: Database, actor: Actor, only: boolean): Promise<void> {
  await db.update(commuters).set({ publicPointsOnly: only }).where(eq(commuters.id, requireCommuter(actor)));
}
