import type { Environment } from './environment.model';

/**
 * Production: real PHP API on the api. subdomain (see Jubicare Backend/DEPLOY_HOSTINGER.md);
 * the mock is compiled out. Replace YOUR-DOMAIN with the real domain before `pnpm build`.
 * deviceBridge is 'ble' so a production build never fills vitals with simulated readings; until
 * the native BLE bridge exists, Bluetooth simply stays "not connected" and vitals are typed in.
 */
export const environment: Environment = {
  production: true,
  useMockBackend: false,
  apiBaseUrl: 'https://api.YOUR-DOMAIN.com/api/v1',
  deviceBridge: 'ble',
  e2e: false,
  mockLatencyMs: [0, 0],
};
