/** npm run setup: migrates, adds configuration, then demo data unless --no-demo is given or this is production. */
import './env.mjs';
import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { openDatabase } from '../src/db/client';
import { seedConfiguration, seedDemo } from '../src/db/seed';
import { demoAccounts, demoPassword } from '../src/db/demo-data';

// A first run on a developer's machine: the timed jobs need a secret shared by the server and `npm run jobs`.
if (process.env.NODE_ENV !== 'production' && !process.env.CRON_SECRET && !existsSync('.env.local')) {
  writeFileSync('.env.local', `# Written by npm run setup. Every setting is explained in .env.example.\nCRON_SECRET=${randomBytes(24).toString('hex')}\n`);
  console.log('Wrote .env.local with a job secret.');
}
const start = Date.now();
let last = start;
const lap = (name: string): void => { if (process.env.TIMING) console.log(`  ${name}: ${Date.now() - last}ms`); last = Date.now(); };
const handle = await openDatabase(undefined, { bulk: true });
try {
  await handle.migrate();
  lap('migrations');
  await seedConfiguration(handle.db);
  lap('configuration');
  if (process.env.NODE_ENV !== 'production' && !process.argv.includes('--no-demo')) {
    await seedDemo(handle.db, Date.now(), (m) => { console.log(m); lap('step'); });
    console.log(`\nDemo accounts (password for all: ${demoPassword})`);
    for (const [role, email] of demoAccounts) console.log(`  ${role.padEnd(9)} ${email}`);
  }
  console.log(`\nReady on ${handle.driver} in ${((Date.now() - start) / 1000).toFixed(1)}s.`);
} finally {
  await handle.close();
}
