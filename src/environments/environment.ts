import type { Environment } from './environment.model';

/** Development: mock backend on, seeded demo data. */
export const environment: Environment = {
  production: false,
  useMockBackend: true,
  apiBaseUrl: '/api/v1',
  deviceBridge: 'mock',
  e2e: false,
  mockLatencyMs: [150, 400],
};
