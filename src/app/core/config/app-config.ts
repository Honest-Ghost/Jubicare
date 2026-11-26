/** Environment access point (02 §6: env is read only through AppConfig). */
import { InjectionToken, type Provider } from '@angular/core';
import type { Environment } from '../../../environments/environment.model';

export type AppConfig = Environment;
export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG');

export function provideAppConfig(config: AppConfig): Provider {
  return { provide: APP_CONFIG, useValue: config };
}
