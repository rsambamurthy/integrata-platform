import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate as drizzleMigrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { env } from '../env.js';
import * as schema from './schema.js';

export const pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: env.DATABASE_POOL_MAX });
export const db = drizzle(pool, { schema });
export { schema };

const here = path.dirname(fileURLToPath(import.meta.url));
/** Versioned migrations in apps/account/drizzle (from server/src/db or server/dist/db). */
export const migrate = () => drizzleMigrate(db, { migrationsFolder: path.resolve(here, '../../../drizzle') });
