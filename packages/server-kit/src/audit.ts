/**
 * The audit log for every Integrata product (STANDARD.md §5: audit log of every change). One append-only table,
 * `kit_audit_log` (from `runKitMigrations`): a trigger refuses UPDATE and DELETE, and rows leave only through
 * `purgeOlderThan` (retention). Actions are UPPER_SNAKE (`DOCUMENT_ADDED`).
 */
import type { SqlClient } from './migrations.js';

export type ActorType = 'USER' | 'KEY' | 'SYSTEM' | 'PLATFORM';

export interface AuditActor {
  type: ActorType;
  /** User id, API key id, or job name. */
  id?: string | null;
  /** The name to show, e.g. "Priya R" or "SmartAppt Gold (key) for Priya R". */
  name?: string | null;
}

export interface AuditEntry {
  tenantId: string | null;
  actor: AuditActor;
  action: string;
  subject?: { type: string; id: string } | null;
  detail?: Record<string, unknown> | null;
  ip?: string | null;
}

export interface AuditRow extends Omit<AuditEntry, 'subject'> { id: string; at: Date; subject: { type: string; id: string } | null }

export interface AuditQuery {
  subject?: { type: string; id: string };
  actorId?: string;
  action?: string;
  from?: Date;
  to?: Date;
  page?: number;
  pageSize?: number;
}

export interface Audit {
  write(e: AuditEntry): Promise<void>;
  /** A workspace's entries, newest first, paged (pageSize max 200). */
  list(tenantId: string | null, q?: AuditQuery): Promise<{ rows: AuditRow[]; total: number }>;
  /** Remove a workspace's entries older than a date (retention); the only way rows leave. Returns how many. */
  purgeOlderThan(tenantId: string, before: Date): Promise<number>;
}

const ACTION = /^[A-Z][A-Z0-9_]{1,62}$/;

/** Pass a pg Pool (purges need their own connection for the transaction) or a dedicated client. */
export function createAudit(db: SqlClient & { connect?: () => Promise<SqlClient & { release(): void }> }): Audit {
  const isPool = (x: unknown): x is { connect: () => Promise<SqlClient & { release(): void }> } => typeof x === 'object' && x !== null && 'totalCount' in x;
  return {
    async write(e) {
      if (!ACTION.test(e.action)) throw new Error(`Audit action must be UPPER_SNAKE: ${e.action}`);
      await db.query(
        `INSERT INTO kit_audit_log (tenant_id, actor_type, actor_id, actor_name, action, subject_type, subject_id, detail, ip)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [e.tenantId, e.actor.type, e.actor.id ?? null, e.actor.name ?? null, e.action, e.subject?.type ?? null, e.subject?.id ?? null,
          e.detail ? JSON.stringify(e.detail) : null, e.ip ?? null]);
    },
    async list(tenantId, q = {}) {
      const where: string[] = [];
      const params: unknown[] = [];
      const add = (sql: string, v: unknown) => { params.push(v); where.push(sql.replace('?', `$${params.length}`)); };
      if (tenantId === null) where.push('tenant_id IS NULL'); else add('tenant_id = ?', tenantId);
      if (q.subject) { add('subject_type = ?', q.subject.type); add('subject_id = ?', q.subject.id); }
      if (q.actorId) add('actor_id = ?', q.actorId);
      if (q.action) add('action = ?', q.action);
      if (q.from) add('at >= ?', q.from);
      if (q.to) add('at < ?', q.to);
      const pageSize = Math.min(Math.max(q.pageSize ?? 50, 1), 200);
      const page = Math.max(q.page ?? 1, 1);
      const w = where.join(' AND ');
      const total = Number((await db.query(`SELECT count(*)::int AS n FROM kit_audit_log WHERE ${w}`, params)).rows[0].n);
      const { rows } = await db.query(
        `SELECT id, tenant_id, at, actor_type, actor_id, actor_name, action, subject_type, subject_id, detail, ip
         FROM kit_audit_log WHERE ${w} ORDER BY at DESC, id DESC LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`, params);
      return {
        total,
        rows: rows.map((r: any) => ({
          id: String(r.id), tenantId: r.tenant_id, at: new Date(r.at), action: r.action, ip: r.ip, detail: r.detail,
          actor: { type: r.actor_type, id: r.actor_id, name: r.actor_name },
          subject: r.subject_type ? { type: r.subject_type, id: r.subject_id } : null,
        })),
      };
    },
    async purgeOlderThan(tenantId, before) {
      // The trigger allows deletes only inside this transaction-local setting.
      const client: SqlClient & { release?: () => void } = isPool(db) ? await db.connect() : db;
      try {
        await client.query('BEGIN');
        await client.query("SELECT set_config('kit.audit_purge', 'on', true)");
        const { rows } = await client.query('DELETE FROM kit_audit_log WHERE tenant_id = $1 AND at < $2 RETURNING id', [tenantId, before]);
        await client.query('COMMIT');
        return rows.length;
      } catch (e) {
        await client.query('ROLLBACK');
        throw e;
      } finally {
        client.release?.();
      }
    },
  };
}
