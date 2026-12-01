import type { Environment } from './environment.model';

/**
 * Production build (also what the Android APK packages via `pnpm cap:sync`): real API, mock
 * compiled out. For now apiBaseUrl is the free Render test API (Jubicare Backend/DEPLOY_FREE_TEST.md);
 * switch it to the client's api. subdomain (DEPLOY_HOSTINGER.md) once hosting exists, then rebuild.
 * deviceBridge is 'ble' so a production build never fills vitals with simulated readings; until
 * the native BLE bridge exists, Bluetooth simply stays "not connected" and vitals are typed in.
 */
export const environment: Environment = {
  production: true,
  useMockBackend: false,
  apiBaseUrl: 'https://jubicare-api.onrender.com/api/v1',
  deviceBridge: 'ble',
  e2e: false,
  mockLatencyMs: [0, 0],
};
