import type { Environment } from './environment.model';

/**
 * Free hosted TEST environment (web app on Vercel, `pnpm build:staging`). The API is reached
 * through Vercel's proxy (`/api/*` → Render, see vercel.json), so it is same-origin for the
 * browser: no CORS for the web app and the refresh cookie is first-party. The Android APK does not
 * use this file (it calls Render directly; see environment.prod.ts).
 */
export const environment: Environment = {
  production: true,
  apiBaseUrl: '/api/v1',
};
