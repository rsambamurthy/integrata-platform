/** oidc-provider storage in Postgres (one table for every kind), so several replicas can share sessions and codes. */
import { and, eq, lt } from 'drizzle-orm';
import { db, schema } from '../db/index.js';

const t = schema.oidcPayloads;
type Payload = Record<string, unknown> & { grantId?: string; userCode?: string; uid?: string; consumed?: number };

export class PgAdapter {
  constructor(private kind: string) {}

  async upsert(id: string, payload: Payload, expiresIn?: number) {
    const expiresAt = expiresIn ? new Date(Date.now() + expiresIn * 1000) : null;
    const row = { id, kind: this.kind, payload, grantId: payload.grantId ?? null, userCode: payload.userCode ?? null, uid: payload.uid ?? null, expiresAt };
    await db.insert(t).values(row).onConflictDoUpdate({ target: [t.kind, t.id], set: row });
  }

  private async one(where: ReturnType<typeof eq>) {
    const [r] = await db.select().from(t).where(and(eq(t.kind, this.kind), where));
    if (!r || (r.expiresAt && r.expiresAt.getTime() < Date.now())) return undefined;
    return { ...r.payload, ...(r.consumedAt ? { consumed: Math.floor(r.consumedAt.getTime() / 1000) } : {}) };
  }

  find(id: string) { return this.one(eq(t.id, id)); }
  findByUserCode(userCode: string) { return this.one(eq(t.userCode, userCode)); }
  findByUid(uid: string) { return this.one(eq(t.uid, uid)); }

  async consume(id: string) { await db.update(t).set({ consumedAt: new Date() }).where(and(eq(t.kind, this.kind), eq(t.id, id))); }
  async destroy(id: string) { await db.delete(t).where(and(eq(t.kind, this.kind), eq(t.id, id))); }
  async revokeByGrantId(grantId: string) { await db.delete(t).where(eq(t.grantId, grantId)); }
}

/** Removes expired records (job, daily). */
export const purgeExpiredPayloads = () => db.delete(t).where(lt(t.expiresAt, new Date()));
