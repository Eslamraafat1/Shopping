import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { LIVE_CHANNEL, openDatabase, type Database, type Handle } from '@/db/client';
import * as schema from '@/db/schema';
import { snapshotPath } from './database-snapshot';

/** Embedded by default. With TEST_DATABASE_URL (a server where databases may be made) the same tests run on real Postgres. */
export async function testDb(): Promise<Pick<Handle, 'db' | 'close' | 'listen'>> {
  const server = process.env.TEST_DATABASE_URL;
  if (server) {
    const { Client } = await import('pg'), name = `test_${randomUUID().replaceAll('-', '')}`, url = new URL(server);
    const run = async (sql: string) => { const c = new Client({ connectionString: server }); await c.connect(); await c.query(sql); await c.end(); };
    await run(`create database ${name}`); url.pathname = `/${name}`;
    const handle = await openDatabase(url.href);
    await handle.migrate();
    return { db: handle.db, listen: handle.listen, close: async () => { await handle.close(); await run(`drop database ${name} with (force)`); } };
  }
  const client = new PGlite({ loadDataDir: new Blob([readFileSync(snapshotPath())]) });
  return { db: drizzle(client, { schema }) as unknown as Database, close: () => client.close(), listen: async (f) => { await client.listen(LIVE_CHANNEL, f); } };
}
