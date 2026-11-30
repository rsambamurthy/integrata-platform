/**
 * Background jobs on Postgres (pg-boss): each job runs once even with several app instances, retries with back-off and
 * survives restarts — no Redis, no setInterval (Integrata Standard §3.1). When the queue is off (tests, scripts,
 * JOBS_ENABLED=false) enqueue() runs the job inline so behaviour stays the same.
 */
import { PgBoss } from 'pg-boss';
import { logger as defaultLogger, type Logger } from './logger.js';

type Handler<T> = (data: T) => Promise<void>;
interface JobDef { handler: Handler<any>; retryLimit: number; retryDelay: number; expireInSeconds: number }
export interface Schedule { name: string; cron: string; data?: object }

export function createJobs(opts: { databaseUrl: string; enabled?: boolean; schema?: string; tz?: string; logger?: Logger }) {
  const log = opts.logger ?? defaultLogger;
  const defs = new Map<string, JobDef>();
  let boss: PgBoss | null = null;

  /** Register a job; `expireInSeconds` is how long one run may take before pg-boss gives up on it. */
  function defineJob<T extends object = object>(name: string, handler: Handler<T>, o: Partial<Omit<JobDef, 'handler'>> = {}) {
    defs.set(name, { handler, retryLimit: 4, retryDelay: 30, expireInSeconds: 300, ...o });
  }

  /** Queue a job (or run it now when the queue is off). `singletonKey` drops duplicates waiting with the same key. */
  async function enqueue<T extends object>(name: string, data: T, o: { singletonKey?: string; startAfter?: Date } = {}) {
    const def = defs.get(name);
    if (!def) throw new Error(`Unknown job ${name}`);
    if (!boss) {
      try { await def.handler(data); } catch (err) { log.error({ err, job: name }, 'inline job failed'); }
      return;
    }
    await boss.send(name, data, { retryLimit: def.retryLimit, retryDelay: def.retryDelay, retryBackoff: true, expireInSeconds: def.expireInSeconds, ...o });
  }

  /**
   * Start workers and cron schedules (5-field cron, at most once a minute). A schedule fires once per minute across all
   * instances; one run of a job at a time (a slow run isn't overlapped by the next).
   */
  async function start(schedules: Schedule[] = []) {
    if (opts.enabled === false) { log.info('job queue disabled — jobs run inline'); return; }
    const b = new PgBoss({ connectionString: opts.databaseUrl, schema: opts.schema ?? 'pgboss' });
    b.on('error', (err) => log.error({ err }, 'job queue error'));
    await b.start();
    for (const [name, def] of defs) {
      await b.createQueue(name, { policy: 'singleton' }).catch(() => {});
      await b.work<object>(name, { batchSize: 1 }, async ([job]) => {
        try { await def.handler(job.data); }
        catch (err) { log.warn({ err, job: name, id: job.id }, 'job failed — will retry'); throw err; }
      });
    }
    for (const s of schedules) await b.schedule(s.name, s.cron, s.data ?? {}, { tz: opts.tz ?? 'Asia/Kolkata' });
    boss = b;
    log.info({ queues: [...defs.keys()], schedules: schedules.map((s) => `${s.name} ${s.cron}`) }, 'job queue started');
  }

  async function stop() { await boss?.stop({ graceful: true }); boss = null; }

  return { defineJob, enqueue, start, stop, running: () => !!boss, names: () => [...defs.keys()] };
}
export type Jobs = ReturnType<typeof createJobs>;
