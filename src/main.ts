import { bootstrapApplication } from '@angular/platform-browser';
import { environment } from './environments/environment';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';
import { loadMockBackend } from './app/mock-loader';

void (async () => {
  const mockProviders = await loadMockBackend(environment);
  await bootstrapApplication(AppComponent, {
    providers: [...appConfig.providers, ...mockProviders],
  });
})().catch((err: unknown) => console.error(err));
