import type { Environment } from './environment.model';

/**
 * Production: real PHP API on the api. subdomain (see Jubicare Backend/DEPLOY_HOSTINGER.md);
 * the mock is compiled out. Replace YOUR-DOMAIN with the real domain before `pnpm build`.
 */
export const environment: Environment = {
  production: true,
  useMockBackend: false,
  apiBaseUrl: 'https://api.YOUR-DOMAIN.com/api/v1',
  deviceBridge: 'mock',
  e2e: false,
  mockLatencyMs: [0, 0],
};
