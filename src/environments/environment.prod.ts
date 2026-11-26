import type { Environment } from './environment.model';

/** Production: real PHP API. Point apiBaseUrl at the server; the mock is compiled out. */
export const environment: Environment = {
  production: true,
  useMockBackend: false,
  apiBaseUrl: '/api/v1',
  deviceBridge: 'mock',
  e2e: false,
  mockLatencyMs: [0, 0],
};
