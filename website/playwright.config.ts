import { defineConfig } from '@playwright/test';

/** Runs against the production build on its own port and its own database. `npm run e2e` prepares both. */
export const base = 'http://localhost:4311';
export const cronSecret = 'e2e-cron-secret';
export default defineConfig({
  testDir: 'tests/e2e', outputDir: '../qa/e2e', timeout: 180_000, workers: 2, fullyParallel: true, reporter: [['list']], expect: { timeout: 20_000 },
  use: { baseURL: base, actionTimeout: 15_000, navigationTimeout: 30_000, channel: 'chrome', trace: 'retain-on-failure', screenshot: 'only-on-failure', reducedMotion: 'reduce' as never },
  webServer: { command: 'npx tsx tests/e2e/prepare.ts && npx next start -p 4311', url: `${base}/api/v1/points`, timeout: 180_000, reuseExistingServer: false,
    env: { APP_URL: base, APP_SECRET: 'e2e-secret-e2e-secret-e2e-secret-e2e', CRON_SECRET: cronSecret, BELMARRA_DATA_DIR: '.data-e2e', UPLOAD_DIR: '.data-e2e/uploads', NODE_ENV: '' } },
});
