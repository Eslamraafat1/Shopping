import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';

const dir = 'node_modules/.cache/test-db';

/** Named after the migrations' content, so any schema change builds a new snapshot. */
export function snapshotPath(): string {
  const hash = createHash('sha256');
  for (const f of readdirSync('drizzle').filter((x) => x.endsWith('.sql')).sort()) hash.update(f).update(readFileSync(`drizzle/${f}`));
  return `${dir}/${hash.digest('hex').slice(0, 16)}.tar`;
}

/** Runs the real migrations once; every test file then starts from a private copy of the result. */
export default async function setup(): Promise<void> {
  const path = snapshotPath();
  if (existsSync(path)) return;
  const client = new PGlite();
  await migrate(drizzle(client), { migrationsFolder: 'drizzle' });
  const dump = await client.dumpDataDir('none');
  mkdirSync(dir, { recursive: true });
  writeFileSync(path, Buffer.from(await dump.arrayBuffer()));
  await client.close();
}
