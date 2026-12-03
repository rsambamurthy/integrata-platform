import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['server/tests/**/*.test.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 30_000,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgresql://vendor:vendor@localhost:5433/integrata_account_test',
      ACCOUNT_URL: 'http://127.0.0.1:41999',
      ACCOUNT_SECRET: 'test-secret-test-secret-test-secret-0123456789',
      ACCOUNT_CLIENTS: JSON.stringify([
        { id: 'vendorgate', name: 'VendorGate', secret: 'vg-secret-0123456789abcdef', redirectUris: ['http://vg.test/api/auth/integrata/callback'], postLogoutRedirectUris: ['http://vg.test/staff/login'] },
        { id: 'quayly', name: 'Quayly', secret: 'qy-secret-0123456789abcdef', redirectUris: ['http://qy.test/api/auth/integrata/callback'] },
      ]),
      LOG_LEVEL: 'silent',
    },
  },
});
