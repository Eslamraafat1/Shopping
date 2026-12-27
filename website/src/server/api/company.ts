import { z } from 'zod';
import * as C from '../company';
import { endpoint, idParams } from './kit';

const sub = z.object({ id: z.string().min(1).max(100), item: z.string().min(1).max(100) });
const ok = { ok: true };
export const companyApi = [
  endpoint({ method: 'GET', path: '/companies/{id}', tag: 'Company', summary: 'Profile, settings and branding', access: 'user_or_key', params: idParams, handler: (c, i) => C.companyProfile(c.db, c.actor, i.params.id) }),
  endpoint({ method: 'GET', path: '/companies/{id}/overview', tag: 'Company', summary: 'Parcels by state and the last 30 days', access: 'user_or_key', params: idParams, handler: (c, i) => C.overview(c.db, c.actor, i.params.id, c.now) }),
  endpoint({ method: 'PUT', path: '/companies/{id}/settings', tag: 'Company', summary: 'Network mode and overflow rules', access: 'user', params: idParams,
    body: z.object({ networkMode: z.enum(['open', 'private', 'private_then_open']), ownCouriersFirst: z.boolean(), overflowAfterMin: z.int().min(0).max(1440) }), handler: (c, i) => C.saveSettings(c.db, c.actor, i.params.id, i.body) }),
  endpoint({ method: 'PUT', path: '/companies/{id}/branding', tag: 'Company', summary: 'Name, colour and messages on the tracking page', access: 'user', params: idParams,
    body: z.object({ displayName: z.string().trim().min(1).max(60), color: z.string().regex(/^#[0-9a-fA-F]{6}$/), messageAr: z.string().trim().max(200).optional(), messageEn: z.string().trim().max(200).optional() }), handler: (c, i) => C.saveBranding(c.db, c.actor, i.params.id, i.body) }),
  endpoint({ method: 'POST', path: '/companies/{id}/import', tag: 'Shipments', summary: 'Create drafts from CSV, with errors by row', access: 'user_or_key', idempotent: true, params: idParams, body: z.object({ csv: z.string().min(1).max(200_000) }),
    handler: (c, i) => C.importShipments(c.db, c.actor, i.params.id, i.body.csv, i.idempotencyKey!, c.now) }),
  endpoint({ method: 'GET', path: '/companies/{id}/network', tag: 'Private network', summary: 'Members of the private network', access: 'user_or_key', params: idParams, handler: (c, i) => C.listNetwork(c.db, c.actor, i.params.id) }),
  endpoint({ method: 'POST', path: '/companies/{id}/network/invite', tag: 'Private network', summary: 'Create a new invitation code', access: 'user', params: idParams, body: z.object({ name: z.string().trim().min(1).max(60), payoutOverride: z.int().min(0).max(100_000).optional() }),
    handler: (c, i) => C.createInvite(c.db, c.actor, i.params.id, i.body.name, i.body.payoutOverride) }),
  endpoint({ method: 'POST', path: '/network/join', tag: 'Private network', summary: 'Ask to join with an invitation code', access: 'user', body: z.object({ code: z.string().min(6).max(20) }), handler: (c, i) => C.joinNetwork(c.db, c.actor, i.body.code) }),
  endpoint({ method: 'PATCH', path: '/companies/{id}/network/{item}', tag: 'Private network', summary: 'Approve, group, prioritise or remove a member', access: 'user', params: sub,
    body: z.object({ status: z.enum(['approved', 'removed']).optional(), group: z.string().trim().max(40).nullable().optional(), priority: z.int().min(0).max(100).optional(), isOwnCourier: z.boolean().optional() }), handler: (c, i) => C.updateMember(c.db, c.actor, i.params.id, i.params.item, i.body) }),
  endpoint({ method: 'GET', path: '/companies/{id}/wallet', tag: 'Money', summary: 'What the company is owed, and its statement', access: 'user_or_key', params: idParams, handler: (c, i) => C.wallet(c.db, c.actor, i.params.id) }),
  endpoint({ method: 'POST', path: '/companies/{id}/payouts', tag: 'Money', summary: 'Request a payout; at least EGP 10, or the whole balance when it is smaller', access: 'user', idempotent: true, params: idParams, body: z.object({ amount: z.int().min(1) }), handler: (c, i) => C.requestPayout(c.db, c.actor, i.params.id, i.body.amount, i.idempotencyKey!) }),
  endpoint({ method: 'GET', path: '/companies/{id}/team', tag: 'Company', summary: 'People with access', access: 'user', params: idParams, handler: async (c, i) => ({ items: await C.team(c.db, c.actor, i.params.id) }) }),
  endpoint({ method: 'POST', path: '/companies/{id}/team', tag: 'Company', summary: 'Give an existing account access', access: 'user', params: idParams, body: z.object({ email: z.email() }), handler: async (c, i) => { await C.addTeamMember(c.db, c.actor, i.params.id, i.body.email); return ok; } }),
  endpoint({ method: 'DELETE', path: '/companies/{id}/team/{item}', tag: 'Company', summary: 'Remove a staff member', access: 'user', params: sub, handler: async (c, i) => { await C.removeTeamMember(c.db, c.actor, i.params.id, i.params.item); return ok; } }),
  endpoint({ method: 'GET', path: '/companies/{id}/api-keys', tag: 'Developers', summary: 'Active API keys', access: 'user', params: idParams, handler: async (c, i) => ({ items: await C.listApiKeys(c.db, c.actor, i.params.id) }) }),
  endpoint({ method: 'POST', path: '/companies/{id}/api-keys', tag: 'Developers', summary: 'Create an API key, shown once', access: 'user', params: idParams, body: z.object({ name: z.string().trim().min(1).max(60), testMode: z.boolean().default(true) }), handler: (c, i) => C.createApiKey(c.db, c.actor, i.params.id, i.body.name, i.body.testMode) }),
  endpoint({ method: 'DELETE', path: '/companies/{id}/api-keys/{item}', tag: 'Developers', summary: 'Revoke an API key', access: 'user', params: sub, handler: async (c, i) => { await C.revokeApiKey(c.db, c.actor, i.params.id, i.params.item); return ok; } }),
  endpoint({ method: 'GET', path: '/companies/{id}/webhooks', tag: 'Developers', summary: 'Webhooks and recent deliveries', access: 'user', params: idParams, handler: (c, i) => C.listWebhooks(c.db, c.actor, i.params.id) }),
  endpoint({ method: 'POST', path: '/companies/{id}/webhooks', tag: 'Developers', summary: 'Add a webhook; the signing secret is shown once', access: 'user', params: idParams, body: z.object({ url: z.url().max(500), events: z.array(z.string().max(60)).min(1).max(20) }), handler: (c, i) => C.createWebhook(c.db, c.actor, i.params.id, i.body.url, i.body.events) }),
  endpoint({ method: 'DELETE', path: '/companies/{id}/webhooks/{item}', tag: 'Developers', summary: 'Delete a webhook', access: 'user', params: sub, handler: async (c, i) => { await C.deleteWebhook(c.db, c.actor, i.params.id, i.params.item); return ok; } }),
];
