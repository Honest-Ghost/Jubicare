/**
 * The only door into the mock backend (02 §2–3). Dynamically imported so the mock lives in its own
 * lazy chunk; production builds replace this file with `mock-loader.disabled.ts`, so they contain
 * no mock code at all.
 */
import type { Provider } from '@angular/core';
import type { AppConfig } from '@core/config/app-config';
import { API_BACKEND_OVERRIDE } from '@core/http/interceptors';

export async function loadMockBackend(config: AppConfig): Promise<Provider[]> {
  if (!config.useMockBackend) return [];
  const { createMockInterceptor } = await import('../mock-backend/mock.interceptor');
  const interceptor = createMockInterceptor({
    apiBaseUrl: config.apiBaseUrl,
    latencyMs: config.mockLatencyMs,
    exposeCaptcha: config.e2e,
  });
  return [{ provide: API_BACKEND_OVERRIDE, useValue: interceptor }];
}
