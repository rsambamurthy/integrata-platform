import { db, schema } from '../db/index.js';

export interface AuditEntry { actorId?: string | null; companyId?: string | null; userId?: string | null; action: string; detail?: Record<string, unknown> }

/** Every change is written to the audit log (Integrata Standard §5). Actions are UPPER_SNAKE. */
export async function audit(e: AuditEntry) {
  await db.insert(schema.auditLog).values({ actorId: e.actorId ?? null, companyId: e.companyId ?? null, userId: e.userId ?? null, action: e.action, detail: e.detail ?? null });
}
