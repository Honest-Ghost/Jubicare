import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  type ApplicationConfig,
} from '@angular/core';
import { MAT_DATE_LOCALE } from '@angular/material/core';
import { provideDateFnsAdapter } from '@angular/material-date-fns-adapter';
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';
import { enIN } from 'date-fns/locale';
import { environment } from '../environments/environment';
import { AuthStore } from '@core/auth/auth.store';
import { provideAppConfig } from '@core/config/app-config';
import { provideDeviceBridge } from '@core/device/device-bridge';
import { APP_INTERCEPTORS } from '@core/http/interceptors';
import { routes } from './app.routes';

/** dd-MM-yyyy everywhere (01 §10). */
const DATE_FORMATS = {
  parse: { dateInput: ['dd-MM-yyyy', 'dd/MM/yyyy', 'yyyy-MM-dd'] },
  display: {
    dateInput: 'dd-MM-yyyy',
    monthYearLabel: 'MMM yyyy',
    dateA11yLabel: 'd MMMM yyyy',
    monthYearA11yLabel: 'MMMM yyyy',
  },
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withViewTransitions({ skipInitialTransition: true }),
      withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
    ),
    provideHttpClient(withFetch(), withInterceptors(APP_INTERCEPTORS)),
    provideAppConfig(environment),
    provideDeviceBridge(environment.deviceBridge),
    provideDateFnsAdapter(DATE_FORMATS),
    { provide: MAT_DATE_LOCALE, useValue: enIN },
    provideAppInitializer(() => inject(AuthStore).restore()),
  ],
};
