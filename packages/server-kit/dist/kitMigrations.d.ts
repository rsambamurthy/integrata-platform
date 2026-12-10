import { type MigrateOptions, type SqlClient } from './migrations.js';
/** Folder of the kit's SQL files (shipped in the package as `sql/`). */
export declare const kitMigrationsDir: string;
/** Apply the kit's migrations on a dedicated connection; recorded in `kit_migrations`, apart from the product's. */
export declare const runKitMigrations: (client: SqlClient, opts?: Pick<MigrateOptions, "logger">) => Promise<string[]>;
