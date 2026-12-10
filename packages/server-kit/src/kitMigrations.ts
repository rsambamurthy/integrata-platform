/** The kit's own tables (sessions, audit log). Each product runs these once at start-up, before its own migrations. */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runMigrations, type MigrateOptions, type SqlClient } from './migrations.js';

/** Folder of the kit's SQL files (shipped in the package as `sql/`). */
export const kitMigrationsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'sql');

/** Apply the kit's migrations on a dedicated connection; recorded in `kit_migrations`, apart from the product's. */
export const runKitMigrations = (client: SqlClient, opts: Pick<MigrateOptions, 'logger'> = {}) =>
  runMigrations(client, kitMigrationsDir, { ...opts, table: 'kit_migrations', lockKey: 'kit_migrations' });
