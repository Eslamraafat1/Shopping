// npm run jobs: calls the job endpoints of the running server every minute. Production uses a scheduler instead.
import './env.mjs';
const base = process.env.APP_URL ?? 'http://localhost:4310';
const secret = process.env.CRON_SECRET;
if (!secret) { console.error('Set CRON_SECRET to the same value the server uses.'); process.exit(1); }
const names = ['plan-trips', 'expire-offers', 'match', 'webhooks', 'push', 'recipients', 'reliability', 'trust', 'plans', 'invoices', 'clean'];
async function tick() {
  for (const name of names) {
    try {
      const res = await fetch(`${base}/api/jobs/${name}`, { method: 'POST', headers: { authorization: `Bearer ${secret}` }, signal: AbortSignal.timeout(55_000) });
      const body = await res.text();
      if (!res.ok || !body.includes('"skipped"')) console.log(new Date().toISOString(), name, res.status, body.slice(0, 200));
    } catch (error) { console.error(name, error.message); }
  }
}
await tick();
if (!process.argv.includes('--once')) setInterval(tick, 60_000);
