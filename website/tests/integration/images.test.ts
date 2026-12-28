import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { ask } from '../../scripts/generate-images';
import { pictures } from '../../scripts/images.manifest';

// Imitates the four paid picture services: each checks its own key and body, and two of them make the caller wait.
const picture = pictures[0]!, bytes = Buffer.from('a picture'), seen: { path: string; body: string }[] = [];
let server: Server, base = '', polls = 0;
beforeAll(async () => {
  server = createServer(async (req, res) => {
    let body = ''; for await (const c of req) body += String(c);
    const path = req.url!, a = req.headers.authorization, send = (status: number, x: unknown) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(x)); };
    seen.push({ path, body });
    if (path === '/file.png') return void res.end(bytes);
    if (path === '/v1/images/generations') return a === 'Bearer open' ? send(200, { data: [{ b64_json: bytes.toString('base64') }] }) : send(401, { error: 'key' });
    if (path === '/v1beta/interactions') return req.headers['x-goog-api-key'] === 'gem' ? send(200, { steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'image', data: bytes.toString('base64') }] }] }) : send(401, {});
    if (path === '/status') return send(200, { status: polls++ ? 'COMPLETED' : 'IN_PROGRESS' });
    if (path === '/response') return send(200, { images: [{ url: `${base}/file.png` }] });
    if (path.startsWith('/fal-ai/')) return a === 'Key fal' ? send(200, { status_url: `${base}/status`, response_url: `${base}/response` }) : send(401, {});
    if (path === '/job') return send(200, { status: 'succeeded', output: [`${base}/file.png`] });
    if (path.startsWith('/v1/models/')) return a === 'Bearer rep' ? send(201, { status: 'processing', urls: { get: `${base}/job` } }) : send(401, {});
    send(404, {});
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  for (const [k, v] of Object.entries({ IMAGE_API_BASE: base, OPENAI_API_KEY: 'open', GEMINI_API_KEY: 'gem', FAL_KEY: 'fal', REPLICATE_API_TOKEN: 'rep' })) vi.stubEnv(k, v);
});
afterAll(() => { vi.unstubAllEnvs(); server.close(); });

for (const provider of ['openai', 'gemini', 'fal', 'replicate'] as const) it(`gets a picture from ${provider}`, async () => {
  const from = seen.length;
  expect((await ask(provider, picture)).toString()).toBe('a picture');
  expect(seen[from]!.body).toContain(JSON.stringify(picture.prompt).slice(1, 40));
}, 20_000);
it('says which key is missing or refused', async () => {
  vi.stubEnv('OPENAI_API_KEY', 'wrong'); await expect(ask('openai', picture)).rejects.toThrow('401');
  vi.stubEnv('OPENAI_API_KEY', ''); await expect(ask('openai', picture)).rejects.toThrow('OPENAI_API_KEY');
});
