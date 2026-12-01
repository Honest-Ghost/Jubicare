import { defineConfig, devices } from '@playwright/test';
import { API_PORT, WEB_PORT } from './e2e/support/api';

/**
 * E2E journeys J1–J4 (07 §4) at phone and desktop sizes, against the real Laravel API
 * (../Jubicare Backend, override with JUBICARE_API_DIR) on a freshly seeded local `jubicare_e2e`
 * MySQL database. Needs PHP and MySQL running locally; PHP_BIN points at php.exe if not on PATH.
 */
const PORT = WEB_PORT;
const channel = process.env['PW_CHANNEL'];

export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env['CI'] ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...(channel ? { channel } : {}),
    launchOptions: { args: ['--disable-dev-shm-usage'] },
  },
  projects: [
    { name: 'phone', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, isMobile: false } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: [
    {
      command: 'pnpm tsx e2e/support/start-api.ts',
      url: `http://localhost:${API_PORT}/up`,
      timeout: 300_000,
      reuseExistingServer: false,
    },
    {
      command: `pnpm ng build --configuration e2e --output-path dist/e2e && node e2e/support/spa-serve.mjs dist/e2e/browser ${PORT}`,
      url: `http://localhost:${PORT}/login`,
      timeout: 300_000,
      reuseExistingServer: !process.env['CI'],
    },
  ],
});
