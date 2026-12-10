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
    subject?: {
        type: string;
        id: string;
    } | null;
    detail?: Record<string, unknown> | null;
    ip?: string | null;
}
export interface AuditRow extends Omit<AuditEntry, 'subject'> {
    id: string;
    at: Date;
    subject: {
        type: string;
        id: string;
    } | null;
}
export interface AuditQuery {
    subject?: {
        type: string;
        id: string;
    };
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
    list(tenantId: string | null, q?: AuditQuery): Promise<{
        rows: AuditRow[];
        total: number;
    }>;
    /** Remove a workspace's entries older than a date (retention); the only way rows leave. Returns how many. */
    purgeOlderThan(tenantId: string, before: Date): Promise<number>;
}
/** Pass a pg Pool (purges need their own connection for the transaction) or a dedicated client. */
export declare function createAudit(db: SqlClient & {
    connect?: () => Promise<SqlClient & {
        release(): void;
    }>;
}): Audit;
