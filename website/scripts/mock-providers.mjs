// Stands in for the outside services: checks credentials and shapes, fails when told to, and signs callbacks.
// Alone: node scripts/mock-providers.mjs (port 4312). Tests start it on a free port.
import { createHash, createHmac } from 'node:crypto';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

export function startMock(port = 0) {
  const calls = [], files = new Map(), fail = [];
  const mac = (k, d) => createHmac('sha256', k).update(d).digest();
  const server = createServer(async (req, res) => {
    const chunks = []; for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks), url = new URL(req.url, 'http://mock'), h = req.headers;
    const send = (status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(body === undefined ? '' : JSON.stringify(body)); };
    calls.push({ method: req.method, path: url.pathname, headers: h, body: raw.toString() });
    if (fail.length) return send(fail.shift(), { error: 'asked to fail' });
    const json = () => JSON.parse(raw.toString());
    if (url.pathname === '/v1/intention/') {
      if (h.authorization !== 'Token pm_secret') return send(401, { detail: 'auth' });
      const b = json();
      if (!Number.isInteger(b.amount) || !b.currency || !Array.isArray(b.payment_methods)) return send(400, { detail: 'fields' });
      if (!b.billing_data?.phone_number) return send(400, { billing_data: { phone_number: ['This field is required.'] } });
      return send(201, { id: 'pi_1', client_secret: 'cs_1', special_reference: b.special_reference, status: 'intended' });
    }
    if (url.pathname === '/v2/charges') {
      if (h.authorization !== 'Bearer tap_secret') return send(401, { errors: [{ code: '2107' }] });
      const b = json();
      if (['amount', 'currency', 'customer', 'source', 'redirect'].some((k) => !b[k])) return send(400, { errors: [{ code: '1125' }] });
      return send(200, { id: 'chg_1', status: 'INITIATED', transaction: { url: 'https://checkout.example/x', created: '1700000000000' } });
    }
    if (url.pathname.startsWith('/2010-04-01/')) return h.authorization === `Basic ${Buffer.from('AC1:tw').toString('base64')}` && new URLSearchParams(raw.toString()).get('To')?.startsWith('+') ? send(201, { sid: 'SM1' }) : send(401, {});
    if (/^\/v[\d.]+\/\d+\/messages$/.test(url.pathname)) return h.authorization === 'Bearer wa' && json().template?.name ? send(200, { messages: [{ id: 'wamid.1' }] }) : send(400, {});
    if (url.pathname === '/emails') return h.authorization === 'Bearer re' && json().from ? send(200, { id: 'e1' }) : send(401, {});
    if (url.pathname === '/token') { const a = new URLSearchParams(raw.toString()).get('assertion')?.split('.') ?? []; return a.length === 3 && JSON.parse(Buffer.from(a[1], 'base64url').toString()).scope?.endsWith('firebase.messaging') ? send(200, { access_token: 'fb_pass', expires_in: 3599, token_type: 'Bearer' }) : send(400, { error: 'invalid_grant' }); }
    if (url.pathname === '/v1/projects/demo-app/messages:send') { const m = json().message, d = m?.data ?? {}; if (h.authorization !== 'Bearer fb_pass') return send(401, {}); if (!m.token || m.notification || Object.values(d).some((v) => typeof v !== 'string')) return send(400, { error: { status: 'INVALID_ARGUMENT' } }); return m.token.includes('dead') ? send(404, { error: { status: 'NOT_FOUND', details: [{ errorCode: 'UNREGISTERED' }] } }) : m.token.includes('broken') ? send(400, {}) : send(200, { name: 'projects/demo-app/messages/1' }); }
    if (url.pathname === '/--/api/v2/push/send') { const b = json(); return b.length > 100 ? send(400, { errors: [{ code: 'PUSH_TOO_MANY_NOTIFICATIONS' }] }) : send(200, { data: b.map((m) => (m.to.includes('dead') ? { status: 'error', details: { error: 'DeviceNotRegistered' } } : { status: 'ok', id: 't' })) }); }
    if (url.pathname.startsWith('/bucket/')) {
      // Recomputes AWS Signature Version 4 on its own, as S3 does.
      const m = /Credential=(\w+)\/(\d{8})\/(\w+)\/s3\/aws4_request, SignedHeaders=([\w;-]+), Signature=(\w+)/.exec(h.authorization ?? '');
      const hash = createHash('sha256').update(raw).digest('hex');
      if (!m || h['x-amz-content-sha256'] !== hash) return send(403, {});
      const canonical = [req.method, url.pathname, '', ...m[4].split(';').map((n) => `${n}:${h[n]}`), '', m[4], hash].join('\n');
      const signing = mac(mac(mac(mac('AWS4s3secret', m[2]), m[3]), 's3'), 'aws4_request');
      if (mac(signing, ['AWS4-HMAC-SHA256', h['x-amz-date'], `${m[2]}/${m[3]}/s3/aws4_request`, createHash('sha256').update(canonical).digest('hex')].join('\n')).toString('hex') !== m[5]) return send(403, {});
      if (req.method === 'PUT') { files.set(url.pathname, raw); return send(200); }
      if (req.method === 'DELETE') { files.delete(url.pathname); res.writeHead(204); return res.end(); }
      const f = files.get(url.pathname); if (!f) return send(404, {});
      res.writeHead(200); return res.end(f);
    }
    return send(404, { error: 'unknown path' });
  });
  return new Promise((done) => server.listen(port, '127.0.0.1', () => done({ url: `http://127.0.0.1:${server.address().port}`, calls, files, fail, close: () => new Promise((r) => server.close(r)) })));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(`Mock providers on ${(await startMock(4312)).url}`);
