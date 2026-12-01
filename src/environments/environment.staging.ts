import type { Environment } from './environment.model';

/**
 * Free hosted TEST environment (web app on Vercel): real API, mock compiled out.
 * The API is reached through Vercel's proxy (`/api/*` → Render, see vercel.json), so it is
 * same-origin for the browser: no CORS for the web app and the refresh cookie is first-party.
 * Build: pnpm build:staging. The Android APK does not use this file (it calls Render directly;
 * see environment.prod.ts and Jubicare Backend/DEPLOY_FREE_TEST.md).
 */
export const environment: Environment = {
  production: true,
  useMockBackend: false,
  apiBaseUrl: '/api/v1',
  deviceBridge: 'ble',
  e2e: false,
  mockLatencyMs: [0, 0],
};
