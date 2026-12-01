import type { Environment } from './environment.model';

/**
 * Local development (`pnpm start`) against the Laravel API on this machine
 * (`php artisan serve --host=localhost`, port 8000). Both sides must use `localhost`, not
 * 127.0.0.1, so the SameSite=Strict refresh cookie is same-site.
 */
export const environment: Environment = {
  production: false,
  apiBaseUrl: 'http://localhost:8000/api/v1',
};
