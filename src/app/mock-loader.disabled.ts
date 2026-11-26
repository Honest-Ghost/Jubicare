/** Production replacement for mock-loader.ts (angular.json fileReplacements): no mock code is bundled. */
import type { Provider } from '@angular/core';
import type { AppConfig } from '@core/config/app-config';

export async function loadMockBackend(_config: AppConfig): Promise<Provider[]> {
  return [];
}
