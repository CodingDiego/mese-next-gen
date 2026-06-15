import pg from 'pg';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { config } from '../config';
import { schema } from './schema';

const { Pool } = pg;

type Db = NodePgDatabase<typeof schema>;

declare global {
  // eslint-disable-next-line no-var
  var __mesePgPool: pg.Pool | undefined;
  // eslint-disable-next-line no-var
  var __meseDb: Db | undefined;
}

export function getPool(): pg.Pool {
  if (!globalThis.__mesePgPool) {
    globalThis.__mesePgPool = new Pool({
      connectionString: config.databaseUrl,
      max: 5,
      idleTimeoutMillis: 30_000,
    });
  }
  return globalThis.__mesePgPool;
}

export function getDb(): Db {
  if (!globalThis.__meseDb) {
    globalThis.__meseDb = drizzle(getPool(), { schema });
  }
  return globalThis.__meseDb;
}

export type { Db };
