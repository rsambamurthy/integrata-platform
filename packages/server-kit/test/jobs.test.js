import { describe, expect, it } from 'vitest';
import pg from 'pg';
import { createJobs } from '../src/index.js';
const DB = process.env.KIT_TEST_DATABASE_URL ?? 'postgresql://vendor:vendor@localhost:5433/kit_test';
async function reachable() { const c = new pg.Client({ connectionString: DB }); try {
    await c.connect();
    await c.end();
    return true;
}
catch {
    return false;
} }
describe('jobs', async () => {
    const ok = await reachable();
    it('run inline when the queue is off', async () => {
        const jobs = createJobs({ databaseUrl: DB, enabled: false });
        let n = 0;
        jobs.defineJob('count', async () => { n++; });
        await jobs.start();
        await jobs.enqueue('count', {});
        expect(n).toBe(1);
        expect(jobs.running()).toBe(false);
    });
    it.runIf(ok)('run each job once across two app instances', async () => {
        const seen = [];
        const make = (who) => { const j = createJobs({ databaseUrl: DB, schema: 'pgboss_test' }); j.defineJob('work', async (d) => { seen.push(`${d.i}`); }); return j; };
        const a = make('a'), b = make('b');
        await a.start();
        await b.start();
        for (let i = 0; i < 20; i++)
            await a.enqueue('work', { i });
        for (let t = 0; t < 60 && seen.length < 20; t++)
            await new Promise((r) => setTimeout(r, 500));
        await a.stop();
        await b.stop();
        expect(seen.length).toBe(20);
        expect(new Set(seen).size).toBe(20);
    });
});
