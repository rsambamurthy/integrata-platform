/** Token signing keys: an RS256 key made on first start, sealed in the database, shared by every replica. */
import { eq } from 'drizzle-orm';
import { exportJWK, generateKeyPair, type JWK } from 'jose';
import { db, schema } from '../db/index.js';
import { seal, unseal } from '../lib/crypto.js';

const ID = 'jwks';

export async function signingKeys(): Promise<{ keys: JWK[] }> {
  const [row] = await db.select().from(schema.signingKeys).where(eq(schema.signingKeys.id, ID));
  if (row) return JSON.parse(unseal(row.sealed));
  const { privateKey } = await generateKeyPair('RS256', { extractable: true });
  const jwk = { ...(await exportJWK(privateKey)), kid: `k${Date.now().toString(36)}`, alg: 'RS256', use: 'sig' };
  const jwks = { keys: [jwk] };
  await db.insert(schema.signingKeys).values({ id: ID, sealed: seal(JSON.stringify(jwks)) }).onConflictDoNothing();
  // Another replica may have won the race: use what is stored.
  const [stored] = await db.select().from(schema.signingKeys).where(eq(schema.signingKeys.id, ID));
  return JSON.parse(unseal(stored.sealed));
}
