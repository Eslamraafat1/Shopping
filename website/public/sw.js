// Belmarra service worker. Two jobs: a page to show when there is no signal, and not downloading the same picture twice.
// It never stores portals, tracking pages, shared links or anything from the API.
const version = 'v1', shell = `shell-${version}`, files = `files-${version}`, keep = 160;
const offline = ['/ar/offline', '/en/offline'];
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(shell);
  for (const url of offline) {
    const r = await fetch(url, { cache: 'reload' }); if (!r.ok) continue;
    const html = await r.clone().text(); await c.put(url, r);
    const parts = [...new Set([...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)].map((m) => m[1]))];
    await Promise.all(parts.map((p) => c.add(p).catch(() => undefined)));
  }
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== shell && k !== files) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(fetch(r).catch(async () => (await caches.match(u.pathname.startsWith('/en') ? offline[1] : offline[0])) ?? Response.error())); return; }
  if (!/^\/(_next\/static|images|icons|vendor|models)\//.test(u.pathname)) return;
  e.respondWith((async () => {
    const hit = await caches.match(r); if (hit) return hit;
    const answer = await fetch(r);
    if (answer.ok && answer.status === 200) { const copy = answer.clone(); e.waitUntil(caches.open(files).then(async (c) => { await c.put(r, copy); const all = await c.keys(); for (const old of all.slice(0, Math.max(0, all.length - keep))) await c.delete(old); })); }
    return answer;
  })());
});
