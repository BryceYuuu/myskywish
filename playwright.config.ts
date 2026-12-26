import { defineConfig } from '@playwright/test';
const baseURL = new URL(process.env.APP_TEST_URL || 'http://127.0.0.1:3002').origin;
const port = new URL(baseURL).port || '3002';
export default defineConfig({
  testDir: './tests', testMatch: '**/*.spec.ts', fullyParallel: false, workers: 1,
  timeout: 45000, expect: { timeout: 10000 }, reporter: [['list'], ['html',{open:'never'}]],
  use: { baseURL, channel: 'chrome', viewport: { width: 1440, height: 1000 }, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: { command: `APP_MODE=demo APP_ORIGIN=${baseURL} npm run dev -- --port ${port}`, url: baseURL, reuseExistingServer: true, timeout: 120000 }
});
