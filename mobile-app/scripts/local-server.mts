/**
 * Runs the website's own API route handlers and the app's web build on one port, without Next.js.
 * For tests and store screenshots only. Start it from the website folder, which has the packages:
 *   cd website && npx tsx ../mobile-app/scripts/local-server.mts
 * PORT (4320), BELMARRA_DATA_DIR (its own database; seeded on first run), WEB_DIR (the exported app).
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { pathToFileURL } from 'node:url';

const website = process.cwd(), port = Number(process.env.PORT ?? 4320);
if (!existsSync(join(website, 'src/server/api/index.ts'))) throw new Error('Run this from the website folder.');
if (process.env.NODE_ENV === 'production') throw new Error('This server is for tests only.');
process.env.BELMARRA_DATA_DIR ??= resolve(website, '../../belmarra-cache/app-data');
process.env.UPLOAD_DIR ??= join(process.env.BELMARRA_DATA_DIR, 'uploads');
process.env.APP_URL ??= `http://localhost:${port}`;
process.env.APP_SECRET ??= 'app-tests-app-tests-app-tests-app-tests';
const web = resolve(process.env.WEB_DIR ?? join(website, '../mobile-app/dist-web'));
const load = <T,>(path: string): Promise<T> => import(pathToFileURL(join(website, 'src', path)).href) as Promise<T>;

type Handler = (request: Request, context: { params: Promise<Record<string, string>> }) => Promise<Response>;
type Route = Record<string, Handler>;
const [{ getHandle, getDb }, { seedConfiguration, seedDemo }] = await Promise.all([load<{ getHandle: () => Promise<{ migrate: () => Promise<void> }>; getDb: () => Promise<never> }>('db/client.ts'), load<{ seedConfiguration: (db: never) => Promise<void>; seedDemo: (db: never, now: number, log: (m: string) => void) => Promise<void> }>('db/seed.ts')]);
await (await getHandle()).migrate();
await seedConfiguration(await getDb());
await seedDemo(await getDb(), Date.now(), console.log);
const v1 = await load<Route>('app/api/v1/[...path]/route.ts'), auth = await load<Route>('app/api/auth/[...all]/route.ts');
const live = await load<Route>('app/api/live/route.ts'), photo = await load<Route>('app/api/photo/[id]/[which]/route.ts'), logo = await load<Route>('app/api/logo/[id]/route.ts');

function route(path: string): [Route, Record<string, string>] | null {
  if (path.startsWith('/api/v1/')) return [v1, {}];
  if (path.startsWith('/api/auth/')) return [auth, {}];
  if (path === '/api/live') return [live, {}];
  const p = /^\/api\/photo\/([^/]+)\/([^/]+)$/.exec(path), g = /^\/api\/logo\/([^/]+)$/.exec(path);
  return p ? [photo, { id: p[1]!, which: p[2]! }] : g ? [logo, { id: g[1]! }] : null;
}
const types: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.svg': 'image/svg+xml' };
function file(path: string, res: ServerResponse): void {
  const wanted = normalize(join(web, decodeURIComponent(path)));
  const found = [wanted, `${wanted}.html`, join(web, 'index.html')].find((f) => f.startsWith(web) && existsSync(f) && statSync(f).isFile());
  if (!found) { res.writeHead(404).end('Export the app first: npm run export:web'); return; }
  res.writeHead(200, { 'content-type': types[extname(found)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  createReadStream(found).pipe(res);
}
async function answer(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const url = new URL(req.url ?? '/', `http://localhost:${port}`), hit = route(url.pathname), method = req.method ?? 'GET';
  if (!hit) return file(url.pathname, res);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
  const gone = new AbortController();
  res.on('close', () => gone.abort());
  const body = method === 'GET' || method === 'HEAD' ? undefined : (Readable.toWeb(req) as ReadableStream);
  const run = hit[0][method];
  if (!run) { res.writeHead(405).end(); return; }
  const r = await run(new Request(url, { method, headers, signal: gone.signal, ...(body ? { body, duplex: 'half' } : {}) } as RequestInit), { params: Promise.resolve(hit[1]) });
  const out: Record<string, string | string[]> = Object.fromEntries(r.headers);
  if (r.headers.getSetCookie().length) out['set-cookie'] = r.headers.getSetCookie();
  res.writeHead(r.status, out);
  if (r.body) Readable.fromWeb(r.body as never).on('error', () => res.end()).pipe(res); else res.end();
}
createServer((req, res) => { answer(req, res).catch((e: unknown) => { console.error(e); if (!res.headersSent) res.writeHead(500); res.end(); }); }).listen(port, () => console.log(`Ready on http://localhost:${port} (web build: ${web})`));
