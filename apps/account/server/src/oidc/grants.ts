/** Grants: what a product may receive about a person, and for which company. Shared by the sign-in steps and the provider. */
import type Provider from 'oidc-provider';
import { db, schema } from '../db/index.js';
import { audit } from '../lib/audit.js';
import { recordProductUse } from '../services/companies.js';

export const SCOPES = ['openid', 'email', 'profile', 'org'] as const;

/** Makes (or tops up) the grant for the product and remembers the chosen company. */
export async function grantFor(provider: Provider, o: { grantId?: string; clientId: string; userId: string; scope?: unknown }, companyId: string) {
  const grant = (o.grantId && await provider.Grant.find(o.grantId)) || new provider.Grant({ accountId: o.userId, clientId: o.clientId });
  const asked = String(o.scope ?? 'openid').split(' ').filter((s) => (SCOPES as readonly string[]).includes(s));
  grant.addOIDCScope(asked.join(' '));
  const grantId = await grant.save();
  await db.insert(schema.grantCompanies).values({ grantId, companyId, userId: o.userId })
    .onConflictDoUpdate({ target: schema.grantCompanies.grantId, set: { companyId, userId: o.userId } });
  await recordProductUse(companyId, o.clientId);
  await audit({ actorId: o.userId, userId: o.userId, companyId, action: 'PRODUCT_SIGN_IN', detail: { product: o.clientId } });
  return grantId;
}
