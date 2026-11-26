/** Shape of every environment file. Read only through `AppConfig` (02 §6). */
export interface Environment {
  readonly production: boolean;
  /** When true the in-app mock backend answers every `/api/v1` call (02 §3). */
  readonly useMockBackend: boolean;
  /** Base URL of the API. Swap to the PHP server URL when the real backend exists. */
  readonly apiBaseUrl: string;
  /** Which DeviceBridge implementation to provide (02 §9). */
  readonly deviceBridge: 'mock' | 'ble';
  /** E2E mode: exposes the captcha answer to Playwright. Never true in a real build. */
  readonly e2e: boolean;
  /** Simulated mock latency range in ms. */
  readonly mockLatencyMs: readonly [number, number];
}
