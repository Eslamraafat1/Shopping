import { z } from 'zod';
import { estimateSchema, tripSchema } from '@/contract/trips';
import * as G from '../growth';
import { hit } from '../rate-limit';
import { endpoint, idParams } from './kit';

const ok = { ok: true };
const tokenParams = z.object({ token: z.string().min(20).max(100) });
export const growthApi = [
  endpoint({ method: 'POST', path: '/estimate', tag: 'Network', summary: 'Estimate a trip’s earnings, with its assumptions', access: 'public', body: estimateSchema, handler: async (c, i) => { await hit(c.db, `estimate:${c.ip}`, 40, 60_000, c.now); return G.estimateTrip(c.db, i.body, c.now); } }),
  endpoint({ method: 'POST', path: '/drafts', tag: 'Network', summary: 'Keep a trip or brand draft until sign-up', access: 'public',
    body: z.discriminatedUnion('kind', [z.object({ kind: z.literal('trip'), data: tripSchema }), z.object({ kind: z.literal('brand'), data: z.object({ name: z.string().trim().min(1).max(60), color: z.string().regex(/^#[0-9a-fA-F]{6}$/) }) })]),
    handler: async (c, i) => { await hit(c.db, `draft:${c.ip}`, 20, 600_000, c.now); return G.saveDraft(c.db, i.body.kind, i.body.data, c.now); } }),
  endpoint({ method: 'GET', path: '/drafts/{token}', tag: 'Network', summary: 'Read a draft', access: 'public', params: tokenParams, handler: (c, i) => G.readDraft(c.db, i.params.token, c.now) }),
  endpoint({ method: 'POST', path: '/drafts/{token}/claim', tag: 'Network', summary: 'Mark a draft as used', access: 'user', params: tokenParams, handler: (c, i) => G.claimDraft(c.db, c.actor, i.params.token, c.now) }),
  endpoint({ method: 'POST', path: '/companies', tag: 'Company', summary: 'Create a company; it ships after verification', access: 'user', idempotent: true, body: z.object({ kind: z.enum(['brand', 'carrier']), name: z.string().trim().min(2).max(60), industry: z.string().max(40).optional(), color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional() }), handler: (c, i) => G.createCompany(c.db, c.actor, i.body) }),
  endpoint({ method: 'GET', path: '/companies/{id}/seals', tag: 'Custody', summary: 'Seal numbers ready to use', access: 'user_or_key', params: idParams, handler: (c, i) => G.availableSeals(c.db, c.actor, i.params.id) }),
  endpoint({ method: 'POST', path: '/companies/{id}/seals', tag: 'Custody', summary: 'Ask for more numbered seals', access: 'user', params: idParams, body: z.object({ quantity: z.int().min(10).max(5000) }), handler: (c, i) => G.requestSeals(c.db, c.actor, i.params.id, i.body.quantity) }),
  endpoint({ method: 'POST', path: '/admin/seal-requests/{id}', tag: 'Admin', summary: 'Issue the seals a company asked for, or decline with zero', access: 'user', params: idParams, body: z.object({ quantity: z.int().min(0).max(5000) }), handler: (c, i) => G.answerSealRequest(c.db, c.actor, i.params.id, i.body.quantity, c.now) }),
  endpoint({ method: 'GET', path: '/companies/{id}/invoices', tag: 'Money', summary: 'Monthly invoices', access: 'user_or_key', params: idParams, handler: async (c, i) => ({ items: await G.listInvoices(c.db, c.actor, i.params.id) }) }),
  endpoint({ method: 'POST', path: '/admin/companies/{id}/seals', tag: 'Admin', summary: 'Issue numbered seals to a company', access: 'user', idempotent: true, params: idParams, body: z.object({ quantity: z.int().min(1).max(5000) }), handler: (c, i) => G.issueSeals(c.db, c.actor, i.params.id, i.body.quantity) }),
  endpoint({ method: 'POST', path: '/shipments/{id}/rating', tag: 'Shipments', summary: 'Rate the other side after a handover', access: 'user', params: idParams, body: z.object({ stars: z.int().min(1).max(5), comment: z.string().trim().max(500).optional() }), handler: async (c, i) => { await G.rate(c.db, c.actor, i.params.id, i.body.stars, i.body.comment); return ok; } }),
  endpoint({ method: 'POST', path: '/shipments/{id}/disputes', tag: 'Shipments', summary: 'Open a dispute', access: 'user', params: idParams, body: z.object({ subject: z.string().trim().min(5).max(500) }), handler: (c, i) => G.openDispute(c.db, c.actor, i.params.id, i.body.subject) }),
  endpoint({ method: 'POST', path: '/admin/disputes/{id}', tag: 'Admin', summary: 'Close a dispute with its outcome', access: 'user', params: idParams, body: z.object({ outcome: z.string().trim().min(5).max(1000) }), handler: (c, i) => G.answerDispute(c.db, c.actor, i.params.id, i.body.outcome) }),
];
