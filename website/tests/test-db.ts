import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import type { Database } from '@/db/client';
import * as schema from '@/db/schema';
import { snapshotPath } from './database-snapshot';

export async function testDb(): Promise<{ db: Database; close: () => Promise<void> }> {
  const client = new PGlite({ loadDataDir: new Blob([readFileSync(snapshotPath())]) });
  return { db: drizzle(client, { schema }) as unknown as Database, close: () => client.close() };
}
