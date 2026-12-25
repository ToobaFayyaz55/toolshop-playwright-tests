import { defineConfig, devices } from '@playwright/test';
import { env } from './src/env';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // A test that only passes the second time is reported as "flaky", not as passed.
  retries: process.env.CI || env.isPublicSite ? 1 : 0,
  workers: process.env.CI || env.isPublicSite ? 2 : 3,
  timeout: env.isPublicSite ? 120_000 : 45_000,
  expect: { timeout: env.isPublicSite ? 30_000 : 10_000 },

  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ...(process.env.CI ? ([['github']] as const) : []),
  ],

  use: {
    baseURL: env.baseUrl,
    // The shop marks its elements with data-test, so getByTestId() should look for that.
    testIdAttribute: 'data-test',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    { name: 'api', testDir: './tests/api' },
    { name: 'chromium', testDir: './tests/ui', use: { ...devices['Desktop Chrome'] } },
    // The most important journeys again, on a phone-sized screen.
    { name: 'mobile', testDir: './tests/ui', grep: /@smoke/, use: { ...devices['Pixel 7'] } },
  ],
});
