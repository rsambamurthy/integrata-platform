// Versioned SQL migrations: files named NNN_what.sql run once each, in order, recorded in schema_migrations.
// The table lives in the connection's current schema, so schema-per-tenant products call this once per schema.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import type { Logger } from './logger.js';

export interface SqlClient {
  query(text: string, params?: unknown[]): Promise<{ rows: any[] }>;
}

export interface Migration { version: string; name: string; file: string; sql: string; checksum: string }

const FILE_RE = /^(\d{3,})_([a-z0-9_]+)\.sql$/;

/** The migration files in a folder, oldest first. Refuses badly named or duplicated versions. */
export function migrationFiles(dir: string): Migration[] {
  const out: Migration[] = [];
  for (const file of fs.readdirSync(dir).sort()) {
    if (!file.endsWith('.sql')) continue;
    const m = FILE_RE.exec(file);
    if (!m) throw new Error(`Migration file name must look like 001_what.sql: ${file}`);
    if (out.some((x) => x.version === m[1])) throw new Error(`Two migrations share version ${m[1]}`);
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    out.push({ version: m[1], name: m[2], file, sql, checksum: createHash('sha256').update(sql).digest('hex') });
  }
  return out;
}

export interface MigrateOptions {
  /** Name used for the advisory lock, so two app instances never migrate the same schema at once. */
  lockKey?: string;
  logger?: Logger;
  /** What to do when an applied file was edited afterwards. Default 'error'. */
  onChanged?: 'error' | 'warn';
  /** Table that records applied files (default `schema_migrations`). The kit's own tables use `kit_migrations`, so its
   *  version numbers never collide with the product's. */
  table?: string;
}

/**
 * Run the pending migrations from `dir` on one connection (use a dedicated client, not a pool:
 * the lock and each file's transaction need the same session). Returns the versions applied.
 */
export async function runMigrations(client: SqlClient, dir: string, opts: MigrateOptions = {}): Promise<string[]> {
  const files = migrationFiles(dir);
  const lock = opts.lockKey ?? 'migrations';
  const table = opts.table ?? 'schema_migrations';
  if (!/^[a-z_][a-z0-9_]*$/.test(table)) throw new Error(`Invalid migrations table name: ${table}`);
  await client.query('SELECT pg_advisory_lock(hashtext($1))', [lock]);
  try {
    await client.query(`CREATE TABLE IF NOT EXISTS ${table} (
      version TEXT PRIMARY KEY, name TEXT NOT NULL, checksum TEXT NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    const done = new Map<string, string>(
      (await client.query(`SELECT version, checksum FROM ${table}`)).rows.map((r) => [r.version, r.checksum]));
    const applied: string[] = [];
    for (const m of files) {
      const was = done.get(m.version);
      if (was) {
        if (was !== m.checksum) {
          const msg = `Migration ${m.file} was changed after it ran (${lock}); add a new migration instead`;
          if (opts.onChanged === 'warn') opts.logger?.warn(msg); else throw new Error(msg);
        }
        continue;
      }
      await client.query('BEGIN');
      try {
        await client.query(m.sql);
        await client.query(`INSERT INTO ${table}(version, name, checksum) VALUES ($1, $2, $3)`, [m.version, m.name, m.checksum]);
        await client.query('COMMIT');
      } catch (e) {
        await client.query('ROLLBACK');
        throw new Error(`Migration ${m.file} failed (${lock}): ${(e as Error).message}`);
      }
      applied.push(m.version);
      opts.logger?.info({ lock, migration: m.file }, 'migration applied');
    }
    return applied;
  } finally {
    await client.query('SELECT pg_advisory_unlock(hashtext($1))', [lock]);
  }
}
