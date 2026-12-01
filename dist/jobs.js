/**
 * Background jobs on Postgres (pg-boss): each job runs once even with several app instances, retries with back-off and
 * survives restarts — no Redis, no setInterval (Integrata Standard §3.1). When the queue is off (tests, scripts,
 * JOBS_ENABLED=false) enqueue() runs the job inline so behaviour stays the same.
 */
import { PgBoss } from 'pg-boss';
import { logger as defaultLogger } from './logger.js';
export function createJobs(opts) {
    const log = opts.logger ?? defaultLogger;
    const defs = new Map();
    let boss = null;
    /** Register a job; `expireInSeconds` is how long one run may take before pg-boss gives up on it. */
    function defineJob(name, handler, o = {}) {
        defs.set(name, { handler, retryLimit: 4, retryDelay: 30, expireInSeconds: 300, policy: 'standard', ...o });
    }
    /** Queue a job (or run it now when the queue is off). `singletonKey` drops duplicates waiting with the same key. */
    async function enqueue(name, data, o = {}) {
        const def = defs.get(name);
        if (!def)
            throw new Error(`Unknown job ${name}`);
        if (!boss) {
            try {
                await def.handler(data);
            }
            catch (err) {
                log.error({ err, job: name }, 'inline job failed');
            }
            return;
        }
        const { policy: _p, handler: _h, ...sendOpts } = def;
        await boss.send(name, data, { ...sendOpts, retryBackoff: true, ...o });
    }
    /**
     * Start workers and cron schedules (5-field cron, at most once a minute). A schedule fires once per minute across all
     * instances; give sweeps `policy: 'singleton'` so a slow run isn't overlapped by the next.
     */
    async function start(schedules = []) {
        if (opts.enabled === false) {
            log.info('job queue disabled — jobs run inline');
            return;
        }
        const b = new PgBoss({ connectionString: opts.databaseUrl, schema: opts.schema ?? 'pgboss' });
        b.on('error', (err) => log.error({ err }, 'job queue error'));
        await b.start();
        for (const [name, def] of defs) {
            await b.createQueue(name, { policy: def.policy }).catch(() => { });
            await b.work(name, { batchSize: 1 }, async ([job]) => {
                try {
                    await def.handler(job.data);
                }
                catch (err) {
                    log.warn({ err, job: name, id: job.id }, 'job failed — will retry');
                    throw err;
                }
            });
        }
        for (const s of schedules)
            await b.schedule(s.name, s.cron, s.data ?? {}, { tz: opts.tz ?? 'Asia/Kolkata' });
        boss = b;
        log.info({ queues: [...defs.keys()], schedules: schedules.map((s) => `${s.name} ${s.cron}`) }, 'job queue started');
    }
    async function stop() { await boss?.stop({ graceful: true }); boss = null; }
    return { defineJob, enqueue, start, stop, running: () => !!boss, names: () => [...defs.keys()] };
}
