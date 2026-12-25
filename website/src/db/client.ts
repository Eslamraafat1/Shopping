import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema';

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;
export type Tx = Parameters<Parameters<Database['transaction']>[0]>[0];
export type Handle = { db: Database; driver: 'postgres' | 'pglite'; migrate: () => Promise<void>; close: () => Promise<void> };

const migrationsFolder = 'drizzle';

/** Tests point BELMARRA_DATA_DIR elsewhere, so they never touch the owner's data. */
const dataDir = (): string => process.env.BELMARRA_DATA_DIR ?? '.data';

/** `memory` gives each test its own database. */
export async function openDatabase(target: string | 'memory' | undefined = process.env.DATABASE_URL, options: { bulk?: boolean } = {}): Promise<Handle> {
  if (target && target !== 'memory') {
    const [{ Pool }, { drizzle }, { migrate }] = await Promise.all([
      import('pg'), import('drizzle-orm/node-postgres'), import('drizzle-orm/node-postgres/migrator'),
    ]);
    const pool = new Pool({ connectionString: target, max: 10 });
    const db = drizzle(pool, { schema });
    return { db: db as unknown as Database, driver: 'postgres', migrate: () => migrate(db, { migrationsFolder }), close: () => pool.end() };
  }
  const [{ PGlite }, { drizzle }, { migrate }] = await Promise.all([
    import('@electric-sql/pglite'), import('drizzle-orm/pglite'), import('drizzle-orm/pglite/migrator'),
  ]);
  if (target !== 'memory') (await import('node:fs')).mkdirSync(dataDir(), { recursive: true });
  // Bulk loading writes to disk once at the end; everyday use writes after every query.
  const client = target === 'memory' ? new PGlite() : new PGlite(`${dataDir()}/pg`, { relaxedDurability: options.bulk ?? false });
  const db = drizzle(client, { schema });
  return { db: db as unknown as Database, driver: 'pglite', migrate: () => migrate(db, { migrationsFolder }), close: () => client.close() };
}

// One instance per process, kept across dev reloads: two PGlite instances on one folder corrupt it.
const store = globalThis as unknown as { __belmarraDb?: Promise<Handle> };

export function getHandle(): Promise<Handle> {
  if (process.env.NEXT_PHASE === 'phase-production-build') throw new Error('The database must not be used during next build');
  store.__belmarraDb ??= openDatabase().catch((error: unknown) => {
    store.__belmarraDb = undefined;
    throw error;
  });
  return store.__belmarraDb;
}
export const getDb = async (): Promise<Database> => (await getHandle()).db;
