import type { Environment } from './environment.model';

/**
 * Local development against the real Laravel API (`php artisan serve --host=localhost`).
 * Both sides must use `localhost` (not 127.0.0.1) so the SameSite=Strict refresh cookie is
 * same-site. Run with: pnpm start:local
 */
export const environment: Environment = {
  production: false,
  useMockBackend: false,
  apiBaseUrl: 'http://localhost:8000/api/v1',
  deviceBridge: 'mock',
  e2e: false,
  mockLatencyMs: [0, 0],
};
