import { defineConfig } from '@playwright/test';

// Separate ports and database so the suite never touches a developer's running app or data/app.db.
const WEB = 'http://localhost:3200';
const API = 'http://localhost:4100';

export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/global-setup.ts',
  fullyParallel: true,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: WEB, channel: 'chrome', trace: 'retain-on-failure' },
  webServer: [
    {
      command: 'npx tsx apps/api/src/server.ts',
      url: `${API}/api/v1/health`,
      reuseExistingServer: true,
      env: { PORT: '4100', DATABASE_URL: './data/e2e.db', WEB_ORIGIN: WEB, LOG_LEVEL: 'warn' },
    },
    {
      command: 'npm run dev -w apps/web -- -p 3200',
      url: WEB,
      reuseExistingServer: true,
      timeout: 120_000,
      env: { API_ORIGIN: API },
    },
  ],
});
