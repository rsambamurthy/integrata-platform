/** Settings from the environment, checked once at start-up. */
import { z } from '@integrata/server-kit';

/** A product that signs people in through the account service (an OpenID Connect client). */
export const clientSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]{1,39}$/, { error: 'Client ids are lower case letters, digits and dashes' }),
  name: z.string().min(1),
  secret: z.string().min(16, { error: 'Client secrets need at least 16 characters' }),
  redirectUris: z.array(z.url()).min(1),
  postLogoutRedirectUris: z.array(z.url()).default([]),
});
export type ProductClient = z.infer<typeof clientSchema>;

const schema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.coerce.number().default(4100),
  DATABASE_URL: z.string().min(1),
  /** Public address of the service, which is also the OpenID Connect issuer, e.g. https://account.integratatech.ai */
  ACCOUNT_URL: z.url(),
  /** Seals signing keys and two-step secrets, and signs cookies. At least 32 characters; never change it once in use. */
  ACCOUNT_SECRET: z.string().min(32, { error: 'ACCOUNT_SECRET needs at least 32 characters' }),
  /** JSON list of the products that may sign people in (see clientSchema). */
  ACCOUNT_CLIENTS: z.string().default('[]'),
  /** smtp(s)://user:pass@host:port — without it, emails are written to the log (development). */
  SMTP_URL: z.string().optional(),
  MAIL_FROM: z.string().default('Integrata <no-reply@integratatech.ai>'),
  DATABASE_POOL_MAX: z.coerce.number().default(10),
});

const raw = schema.parse(process.env);

let clients: ProductClient[];
try { clients = z.array(clientSchema).parse(JSON.parse(raw.ACCOUNT_CLIENTS)); }
catch (e) { throw new Error(`ACCOUNT_CLIENTS is not valid: ${(e as Error).message}`); }

export const env = {
  ...raw,
  production: raw.NODE_ENV === 'production',
  test: raw.NODE_ENV === 'test',
  baseUrl: raw.ACCOUNT_URL.replace(/\/$/, ''),
  clients,
};
