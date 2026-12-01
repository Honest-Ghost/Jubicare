import type { Environment } from './environment.model';

/**
 * Playwright runs: the e2e build talks to a throwaway Laravel API on port 8001 that
 * playwright.config.ts starts with a freshly seeded `jubicare_e2e` database.
 */
export const environment: Environment = {
  production: false,
  apiBaseUrl: 'http://localhost:8001/api/v1',
};
