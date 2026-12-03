import { createJobs, logger } from '@integrata/server-kit';
import { createApp } from './app.js';
import { migrate } from './db/index.js';
import { env } from './env.js';
import { purgeExpiredPayloads } from './oidc/adapter.js';
import { purgeExpiredSessions } from './services/sessions.js';

await migrate();
const jobs = createJobs({ databaseUrl: env.DATABASE_URL, enabled: !env.test, logger });
jobs.defineJob('account.purge', async () => { await purgeExpiredSessions(); await purgeExpiredPayloads(); }, { policy: 'singleton' });
await jobs.start([{ name: 'account.purge', cron: '17 3 * * *' }]);

const { app } = await createApp();
app.listen(env.PORT, () => logger.info({ port: env.PORT, issuer: env.baseUrl, products: env.clients.map((c) => c.id) }, 'Integrata account service started'));
