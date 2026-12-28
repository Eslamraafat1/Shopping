import { z } from 'zod';
import * as P from '../people';
import { setPublicPointsOnly } from '../papers';
import { saveFace } from '../photos';
import { endpoint, idParams } from './kit';

const ok = { ok: true };
const minute = z.int().min(0).max(1439);
const image = z.string().min(100).max(11_500_000);
const target = z.object({ kind: z.enum(['user', 'company']), id: z.string().min(1).max(100) });
export const accountApi = [
  endpoint({ method: 'GET', path: '/me', tag: 'Account', summary: 'Who is signed in and what they can open', access: 'user', handler: async (c) => { const a = P.requireUser(c.actor); return { userId: a.userId, staff: a.staff, commuter: a.commuterId !== null, companies: a.companies, pointIds: a.pointIds }; } }),
  endpoint({ method: 'DELETE', path: '/me', tag: 'Account', summary: 'Delete my account and personal data', access: 'user', body: z.object({ confirm: z.literal('DELETE') }), handler: async (c) => { await P.deleteAccount(c.db, c.actor); return ok; } }),
  endpoint({ method: 'POST', path: '/me/commuter', tag: 'Commuter', summary: 'Apply to carry parcels; 18 and over', access: 'user', body: z.object({ firstName: z.string().trim().min(2).max(30), birthDate: z.iso.date() }), handler: (c, i) => P.applyAsCommuter(c.db, c.actor, i.body, c.now) }),
  endpoint({ method: 'GET', path: '/me/commuter', tag: 'Commuter', summary: 'Parcels in hand, trust, earnings and work settings', access: 'user', handler: (c) => P.commuterHome(c.db, c.actor) }),
  endpoint({ method: 'PUT', path: '/me/commuter/documents', tag: 'Commuter', summary: 'Upload an identity document; stored encrypted', access: 'user', body: z.object({ kind: z.enum(['national_id_front', 'national_id_back', 'passport', 'selfie', 'student_card']), image }), handler: (c, i) => P.uploadIdentity(c.db, c.actor, i.body.kind, i.body.image, c.now) }),
  endpoint({ method: 'PUT', path: '/me/commuter/photo', tag: 'Commuter', summary: 'Add, change or remove the photo a company sees while I carry its parcel', access: 'user', body: z.object({ image: image.nullable() }), handler: (c, i) => saveFace(c.db, c.actor, i.body.image) }),
  endpoint({ method: 'PUT', path: '/me/commuter/pickups', tag: 'Safety', summary: 'Collect only at public points, or from company addresses as well', access: 'user', body: z.object({ publicPointsOnly: z.boolean() }), handler: async (c, i) => { await setPublicPointsOnly(c.db, c.actor, i.body.publicPointsOnly); return ok; } }),
  endpoint({ method: 'PUT', path: '/me/commuter/work', tag: 'Commuter', summary: 'Work modes, days off, quiet hours', access: 'user',
    body: z.object({ rules: z.array(z.object({ mode: z.enum(['route', 'on_demand', 'full_time']), days: z.array(z.int().min(0).max(6)).min(1).max(7), startMin: minute, endMin: minute, maxParcels: z.int().min(1).max(15) })).max(20), daysOff: z.array(z.iso.date()).max(60).default([]), paused: z.boolean().default(false), quietStartMin: minute.optional(), quietEndMin: minute.optional(), dailyNotificationLimit: z.int().min(0).max(20).optional() }),
    handler: async (c, i) => { await P.saveWork(c.db, c.actor, i.body); return ok; } }),
  endpoint({ method: 'POST', path: '/me/commuter/payouts', tag: 'Money', summary: 'Request my earnings; at least EGP 10, or the whole balance when it is smaller', access: 'user', idempotent: true, body: z.object({ amount: z.int().min(1) }), handler: (c, i) => P.requestCommuterPayout(c.db, c.actor, i.body.amount, i.idempotencyKey!) }),
  endpoint({ method: 'POST', path: '/me/commuter/trust/{id}/appeal', tag: 'Commuter', summary: 'Appeal a change to my trust level', access: 'user', params: idParams, body: z.object({ text: z.string().trim().min(5).max(1000) }), handler: async (c, i) => { await P.appealTrust(c.db, c.actor, i.params.id, i.body.text); return ok; } }),
  endpoint({ method: 'POST', path: '/me/pause', tag: 'Safety', summary: 'Pause or resume every trip at once', access: 'user', body: z.object({ paused: z.boolean() }), handler: async (c, i) => { await P.pauseEverything(c.db, c.actor, i.body.paused); return ok; } }),
  endpoint({ method: 'POST', path: '/me/safety', tag: 'Safety', summary: 'Report a personal safety problem; does not call emergency services', access: 'user', body: z.object({ details: z.string().trim().min(3).max(1000) }), handler: (c, i) => P.safetyReport(c.db, c.actor, i.body.details) }),
  endpoint({ method: 'GET', path: '/me/blocks', tag: 'Safety', summary: 'People and companies I blocked', access: 'user', handler: async (c) => ({ items: await P.listBlocks(c.db, c.actor) }) }),
  endpoint({ method: 'POST', path: '/me/blocks', tag: 'Safety', summary: 'Block a person or company', access: 'user', body: target, handler: async (c, i) => { await P.block(c.db, c.actor, i.body.kind, i.body.id); return ok; } }),
  endpoint({ method: 'DELETE', path: '/me/blocks', tag: 'Safety', summary: 'Remove a block', access: 'user', body: target, handler: async (c, i) => { await P.unblock(c.db, c.actor, i.body.kind, i.body.id); return ok; } }),
  endpoint({ method: 'POST', path: '/shipments/{id}/share', tag: 'Safety', summary: 'Share this handover with someone I trust for four hours', access: 'user', params: idParams, handler: (c, i) => P.shareHandover(c.db, c.actor, i.params.id, c.now) }),
  endpoint({ method: 'GET', path: '/shared/{token}', tag: 'Safety', summary: 'What a trusted person sees', access: 'public', params: z.object({ token: z.string().min(20).max(100) }), handler: (c, i) => P.readShare(c.db, i.params.token, c.now) }),
  endpoint({ method: 'GET', path: '/me/notifications', tag: 'Messages', summary: 'My inbox', access: 'user', handler: async (c) => ({ items: await P.inbox(c.db, c.actor) }) }),
  endpoint({ method: 'POST', path: '/me/notifications/read', tag: 'Messages', summary: 'Mark everything read', access: 'user', handler: async (c) => { await P.markRead(c.db, c.actor); return ok; } }),
  endpoint({ method: 'GET', path: '/me/notification-preferences', tag: 'Messages', summary: 'My quiet hours and daily limit', access: 'user', handler: (c) => P.notificationPrefs(c.db, c.actor) }),
  endpoint({ method: 'PUT', path: '/me/notification-preferences', tag: 'Messages', summary: 'Change my quiet hours and daily limit; equal hours mean no quiet time', access: 'user', body: z.object({ quietStartMin: minute, quietEndMin: minute, dailyNotificationLimit: z.int().min(0).max(20) }), handler: (c, i) => P.saveNotificationPrefs(c.db, c.actor, i.body) }),
  endpoint({ method: 'PUT', path: '/me/push-token', tag: 'Messages', summary: 'Register this phone', access: 'user', body: z.object({ token: z.string().min(10).max(300), platform: z.enum(['ios', 'android', 'web']) }), handler: async (c, i) => { await P.savePushToken(c.db, c.actor, i.body.token, i.body.platform); return ok; } }),
  endpoint({ method: 'GET', path: '/conversations', tag: 'Messages', summary: 'My conversations', access: 'user', handler: async (c) => ({ items: await P.listConversations(c.db, c.actor) }) }),
  endpoint({ method: 'POST', path: '/conversations', tag: 'Messages', summary: 'Write to support, or about a parcel', access: 'user', body: z.object({ kind: z.enum(['support', 'shipment']), shipmentId: z.string().max(100).optional(), subject: z.string().trim().max(120).optional(), body: z.string().trim().min(1).max(2000) }), handler: (c, i) => P.openConversation(c.db, c.actor, i.body) }),
  endpoint({ method: 'GET', path: '/conversations/{id}', tag: 'Messages', summary: 'Read a conversation', access: 'user', params: idParams, handler: (c, i) => P.readConversation(c.db, c.actor, i.params.id) }),
  endpoint({ method: 'POST', path: '/conversations/{id}', tag: 'Messages', summary: 'Reply', access: 'user', params: idParams, body: z.object({ body: z.string().trim().min(1).max(2000) }), handler: async (c, i) => { await P.sendMessage(c.db, c.actor, i.params.id, i.body.body); return ok; } }),
];
