import { callerIp, readText } from '@/server/caller';
import { z } from 'zod';
import { brand } from '@/config/brand';
import type { Database } from '@/db/client';
import { loadKeyActor, loadUserActor, type Actor } from '../actor';
import type { Auth } from '../auth';
import { AppError } from '../errors';
import { failure, json, match, once, type Endpoint } from './kit';
import { commuterApi } from './people';
import { accountApi } from './account';
import { companyApi } from './company';
import { connectionsApi } from './connections';
import { networkApi } from './network';
import { growthApi } from './growth';
import { openApi } from './open';
import { operationsApi } from './operations';
import { shippingApi } from './shipping';
import { siteApi } from './site';

export const endpoints: readonly Endpoint[] = [...openApi, ...shippingApi, ...commuterApi, ...companyApi, ...accountApi, ...operationsApi, ...growthApi, ...connectionsApi, ...networkApi, ...siteApi];
const BASE = '/api/v1';
const MAX_BODY = 256 * 1024;
const PHOTO_PATHS = /^\/(me\/commuter\/(documents|photo)|photos|companies\/[^/]+\/(logo|papers)|admin\/site(\/images)?)$/;
const MAX_PHOTO_BODY = 12 * 1024 * 1024;

async function identify(db: Database, auth: Auth, request: Request): Promise<Actor | null> {
  const bearer = /^Bearer (bm_(?:test|live)_\S+)$/.exec(request.headers.get('authorization') ?? '')?.[1];
  if (bearer) return loadKeyActor(db, bearer);
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return null;
  // A browser always sends Origin on a write; one from another site must not act with this person's cookie.
  const origin = request.headers.get('origin');
  if (request.method !== 'GET' && origin && origin !== new URL(process.env.APP_URL ?? request.url).origin && !origin.startsWith(`${brand.appScheme}://`)) throw new AppError('forbidden');
  return loadUserActor(db, session.user.id);
}

export async function handle(request: Request, deps: { db: Database; auth: Auth; now?: number }): Promise<Response> {
  try {
    const url = new URL(request.url);
    const path = url.pathname.slice(BASE.length) || '/';
    let found: { e: Endpoint; params: Record<string, string> } | null = null, known = false;
    for (const e of endpoints) {
      const params = match(e.path, path);
      if (!params) continue;
      known = true;
      if (e.method === request.method) { found = { e, params }; break; }
    }
    if (!found) return known ? json({ error: { code: 'method_not_allowed' } }, 405) : json({ error: { code: 'not_found' } }, 404);
    const { e } = found;
    const actor = await identify(deps.db, deps.auth, request);
    if (e.access !== 'public' && !actor) throw new AppError('unauthenticated');
    if (e.access === 'user' && actor?.kind !== 'user') throw new AppError('forbidden');
    const text = e.body ? await readText(request, PHOTO_PATHS.test(path) ? MAX_PHOTO_BODY : MAX_BODY) : '';
    let raw: unknown;
    try { raw = text ? JSON.parse(text) : undefined; } catch { throw new AppError('invalid', { reason: 'not_json' }); }
    const input = { params: e.params?.parse(found.params) ?? {}, query: e.query?.parse(Object.fromEntries(url.searchParams)) ?? {}, body: e.body?.parse(raw) };
    const key = request.headers.get('idempotency-key')?.slice(0, 100);
    if (e.idempotent && !key) throw new AppError('invalid', { header: 'Idempotency-Key' });
    const ctx = { db: deps.db, actor: actor ?? { kind: 'system' as const }, now: deps.now ?? Date.now(), ip: callerIp(request.headers) };
    const run = () => e.handler(ctx as never, { ...input, ...(key ? { idempotencyKey: key } : {}) } as never);
    const who = actor?.kind === 'user' ? actor.userId : actor?.kind === 'api_key' ? actor.companyId : 'public';
    const answer = json((e.idempotent ? await once(deps.db, `${who}:${e.method} ${path}`, key!, text, run) : await run()) ?? null);
    // Open facts such as points and promises may be read by a shop's own page; no cookie is ever sent with them.
    if (e.access === 'public' && e.method === 'GET') answer.headers.set('access-control-allow-origin', '*');
    return answer;
  } catch (error) {
    return failure(error);
  }
}

/** Built from the same registry that serves requests, so it cannot drift. */
export function openApiDocument() {
  const paths: Record<string, Record<string, unknown>> = {};
  const schema = (s: z.ZodType) => z.toJSONSchema(s, { io: 'input', unrepresentable: 'any' });
  for (const e of endpoints) {
    const parameters = [['path', e.params], ['query', e.query]].flatMap(([where, s]) => {
      if (!s) return [];
      const j = schema(s as z.ZodType) as { properties?: Record<string, unknown>; required?: string[] };
      return Object.entries(j.properties ?? {}).map(([name, v]) => ({ name, in: where, required: where === 'path' || (j.required ?? []).includes(name), schema: v }));
    });
    if (e.idempotent) parameters.push({ name: 'Idempotency-Key', in: 'header', required: true, schema: { type: 'string', maxLength: 100 } });
    (paths[BASE + e.path] ??= {})[e.method.toLowerCase()] = {
      summary: e.summary, tags: [e.tag], parameters, security: e.access === 'public' ? [] : e.access === 'user' ? [{ session: [] }] : [{ session: [] }, { apiKey: [] }],
      ...(e.body ? { requestBody: { required: true, content: { 'application/json': { schema: schema(e.body) } } } } : {}),
      responses: { 200: { description: 'Success' }, default: { description: 'Error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } } },
    };
  }
  return { openapi: '3.1.0', info: { title: `${brand.name.en} API`, version: '1.0.0', description: 'Amounts are integers in minor units. Times are ISO 8601 with an offset.' }, paths,
    components: { schemas: { Error: { type: 'object', required: ['error'], properties: { error: { type: 'object', required: ['code'], properties: { code: { type: 'string' }, details: {} } } } } },
      securitySchemes: { session: { type: 'apiKey', in: 'cookie', name: 'better-auth.session_token' }, apiKey: { type: 'http', scheme: 'bearer' } } } };
}
