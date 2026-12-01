import type { Environment } from './environment.model';

/**
 * Production build (`pnpm build`), which is also what the Android APK packages (`pnpm cap:sync`).
 * For now apiBaseUrl is the free Render test API (Jubicare Backend/DEPLOY_FREE_TEST.md); switch it
 * to the client's api. subdomain (DEPLOY_HOSTINGER.md) once hosting exists, then rebuild the APK.
 */
export const environment: Environment = {
  production: true,
  apiBaseUrl: 'https://jubicare-api.onrender.com/api/v1',
};
