import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema';

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;
export type Tx = Parameters<Parameters<Database['transaction']>[0]>[0];
export type Handle = { db: Database; driver: 'postgres' | 'pglite'; migrate: () => Promise<void>; close: () => Promise<void>;
  /** Calls back for every database notification on the live channel, on both drivers. */
  listen: (onMessage: (payload: string) => void) => Promise<void> };
export const LIVE_CHANNEL = 'belmarra_live';

const migrationsFolder = 'drizzle';

/** Tests point BELMARRA_DATA_DIR elsewhere, so they never touch the owner's data. */
const dataDir = (): string => process.env.BELMARRA_DATA_DIR ?? '.data';

/** `memory` gives each test its own database. */
export async function openDatabase(target: string | 'memory' | undefined = process.env.DATABASE_URL, options: { bulk?: boolean } = {}): Promise<Handle> {
  if (target && target !== 'memory') {
    const [{ Pool, Client }, { drizzle }, { migrate }] = await Promise.all([
      import('pg'), import('drizzle-orm/node-postgres'), import('drizzle-orm/node-postgres/migrator'),
    ]);
    const pool = new Pool({ connectionString: target, max: 10 });
    const db = drizzle(pool, { schema });
    return { db: db as unknown as Database, driver: 'postgres', migrate: () => migrate(db, { migrationsFolder }), close: () => pool.end(),
      listen: (onMessage) => keepListening(() => new Client({ connectionString: target }), onMessage) };
  }
  const [{ PGlite }, { drizzle }, { migrate }] = await Promise.all([
    import('@electric-sql/pglite'), import('drizzle-orm/pglite'), import('drizzle-orm/pglite/migrator'),
  ]);
  if (target !== 'memory') (await import('node:fs')).mkdirSync(dataDir(), { recursive: true });
  // Bulk loading writes to disk once at the end; everyday use writes after every query.
  const client = target === 'memory' ? new PGlite() : new PGlite(`${dataDir()}/pg`, { relaxedDurability: options.bulk ?? false });
  const db = drizzle(client, { schema });
  return { db: db as unknown as Database, driver: 'pglite', migrate: () => migrate(db, { migrationsFolder }), close: () => client.close(),
    listen: async (onMessage) => { await client.listen(LIVE_CHANNEL, onMessage); } };
}

type Listener = { connect: () => Promise<unknown>; query: (q: string) => Promise<unknown>; end: () => Promise<void>; on: (e: 'notification' | 'error' | 'end', f: (m: { payload?: string }) => void) => unknown };
/** One connection only for listening; a dropped one is replaced. */
async function keepListening(make: () => unknown, onMessage: (payload: string) => void): Promise<void> {
  const c = make() as Listener;
  let gone = false;
  const again = (): void => { if (gone) return; gone = true; void c.end().catch(() => undefined); setTimeout(() => void keepListening(make, onMessage).catch(() => undefined), 3000); };
  c.on('notification', (m) => onMessage(m.payload ?? ''));
  c.on('error', again); c.on('end', again);
  try { await c.connect(); await c.query(`listen ${LIVE_CHANNEL}`); } catch { again(); }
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
