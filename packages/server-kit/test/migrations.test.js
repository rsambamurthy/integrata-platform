import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import pg from 'pg';
import { runMigrations, migrationFiles } from '../src/index.js';
const DB = process.env.KIT_TEST_DATABASE_URL ?? 'postgresql://vendor:vendor@localhost:5433/kit_test';
async function reachable() { const c = new pg.Client({ connectionString: DB }); try {
    await c.connect();
    await c.end();
    return true;
}
catch {
    return false;
} }
function folder(files) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mig-'));
    for (const [f, s] of Object.entries(files))
        fs.writeFileSync(path.join(d, f), s);
    return d;
}
describe('migrations', async () => {
    const ok = await reachable();
    it('refuses badly named files', () => {
        expect(() => migrationFiles(folder({ 'add things.sql': 'SELECT 1' }))).toThrow(/001_what/);
    });
    it.runIf(ok)('apply each file once, per schema, safely from two instances', async () => {
        const dir = folder({ '001_base.sql': 'CREATE TABLE items(id INT PRIMARY KEY)', '002_more.sql': 'ALTER TABLE items ADD COLUMN name TEXT' });
        const pool = new pg.Pool({ connectionString: DB });
        await pool.query('DROP SCHEMA IF EXISTS mig_a CASCADE; CREATE SCHEMA mig_a');
        const run = async () => { const c = await pool.connect(); try {
            await c.query('SET search_path TO mig_a');
            return await runMigrations(c, dir, { lockKey: 'mig_a' });
        }
        finally {
            c.release();
        } };
        const [x, y] = await Promise.all([run(), run()]);
        expect([...x, ...y].sort()).toEqual(['001', '002']);
        expect(await run()).toEqual([]);
        fs.writeFileSync(path.join(dir, '002_more.sql'), 'ALTER TABLE items ADD COLUMN other TEXT');
        await expect(run()).rejects.toThrow(/changed after it ran/);
        fs.writeFileSync(path.join(dir, '003_bad.sql'), 'ALTER TABLE nope ADD COLUMN x INT');
        fs.writeFileSync(path.join(dir, '002_more.sql'), 'ALTER TABLE items ADD COLUMN name TEXT');
        await expect(run()).rejects.toThrow(/003_bad.sql failed/);
        const { rows } = await pool.query('SELECT version FROM mig_a.schema_migrations ORDER BY 1');
        expect(rows.map((r) => r.version)).toEqual(['001', '002']);
        await pool.end();
    });
});
