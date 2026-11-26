/** Root: skip link, global progress bar, runtime partner colour (05 §1 `--brand-600` override). */
import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterOutlet } from '@angular/router';
import { AuthStore } from '@core/auth/auth.store';
import { LoadingService } from '@core/http/loading.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, MatProgressBarModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="skip-link" href="#main">Skip to content</a>
    @if (loading.isBusy()) {
      <mat-progress-bar
        mode="indeterminate"
        class="!fixed left-0 top-0 z-[1000]"
        aria-label="Loading"
      />
    }
    <router-outlet />
  `,
})
export class AppComponent {
  protected readonly loading = inject(LoadingService);

  constructor() {
    const auth = inject(AuthStore);
    effect(() => {
      const color = auth.partner()?.primaryColor;
      if (color && /^#[0-9a-fA-F]{6}$/.test(color))
        document.documentElement.style.setProperty('--brand-600', color);
    });
  }
}
