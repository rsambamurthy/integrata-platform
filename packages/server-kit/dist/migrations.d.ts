import type { Logger } from './logger.js';
export interface SqlClient {
    query(text: string, params?: unknown[]): Promise<{
        rows: any[];
    }>;
}
export interface Migration {
    version: string;
    name: string;
    file: string;
    sql: string;
    checksum: string;
}
/** The migration files in a folder, oldest first. Refuses badly named or duplicated versions. */
export declare function migrationFiles(dir: string): Migration[];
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
export declare function runMigrations(client: SqlClient, dir: string, opts?: MigrateOptions): Promise<string[]>;
