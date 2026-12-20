import { defineConfig, devices } from '@playwright/test';

// #region config
export default defineConfig({
  testDir: './e2e',
  // FULLY_PARALLEL=0 switches to file-level sharding, for the comparison.
  fullyParallel: process.env.FULLY_PARALLEL !== '0',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? 'blob' : 'html',
  use: { baseURL: 'http://localhost:3100', trace: 'on-first-retry' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node src/server.ts',
    url: 'http://localhost:3100/health',
    reuseExistingServer: !process.env.CI,
  },
});
// #endregion config
