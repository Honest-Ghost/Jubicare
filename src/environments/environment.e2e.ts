import type { Environment } from './environment.model';

/** Playwright runs: mock on, zero latency, captcha answer exposed via window.__TEST_CAPTCHA__. */
export const environment: Environment = {
  production: false,
  useMockBackend: true,
  apiBaseUrl: '/api/v1',
  deviceBridge: 'mock',
  e2e: true,
  mockLatencyMs: [0, 0],
};
