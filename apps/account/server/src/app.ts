/** The account service's web app: security set-up from the server kit, the JSON APIs, the OpenID Connect provider and the screens. */
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type Provider from 'oidc-provider';
import { csrfGuard, errorHandler, healthHandler, noStore, securityHeaders } from '@integrata/server-kit';
import { pool } from './db/index.js';
import { env } from './env.js';
import { createProvider } from './oidc/provider.js';
import { webDist } from './oidc/pages.js';
import { companyRoutes, meRoutes } from './routes/account.js';
import { authRoutes } from './routes/auth.js';
import { interactionRoutes } from './routes/interaction.js';

export async function createApp(opts: { provider?: Provider } = {}) {
  const provider = opts.provider ?? await createProvider();
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(securityHeaders({ https: env.production }));

  app.get('/api/health', healthHandler({ check: () => pool.query('select 1') }));

  const json = express.json({ limit: '100kb' });
  app.use('/api', noStore, csrfGuard(), json);
  app.use('/api/auth', authRoutes());
  app.use('/api/me', meRoutes());
  app.use('/api/companies', companyRoutes());
  app.use('/api', (_req, _res, next) => next(Object.assign(new Error('Not found'), { status: 404 })));

  // Product sign-in steps (the interaction cookie is scoped to this path).
  app.use('/interaction/:uid', (req, res, next) => (req.method === 'GET' && req.path === '/' ? next('route') : next()));
  app.use('/interaction/:uid', noStore, csrfGuard(), json, interactionRoutes(provider));

  // OpenID Connect: discovery, authorize, token, keys, sign-out. oidc-provider reads the body itself.
  const oidc = provider.callback();
  app.use((req, res, next) => (req.path.startsWith('/oidc/') || req.path.startsWith('/.well-known/') ? oidc(req, res) : next()));

  // Screens (built by Vite). Any other page address opens the app, which routes on the client.
  if (fs.existsSync(path.join(webDist, 'index.html'))) {
    app.use(express.static(webDist, { index: false, maxAge: '1h' }));
    app.get(/^\/(?!api\/|oidc\/).*/, (_req, res) => { res.set('Cache-Control', 'no-store'); res.sendFile(path.join(webDist, 'index.html')); });
  }

  app.use(errorHandler());
  return { app, provider };
}
