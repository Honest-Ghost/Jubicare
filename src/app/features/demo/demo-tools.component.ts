/**
 * Prototype tooling, not a product feature (02 §3): resets the mock database to a fresh seed
 * anchored to today. The route exists only when `useMockBackend` is true.
 */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ApiClient } from '@core/api/api-client';
import { ConfirmDialogService } from '@shared/ui/confirm-dialog';
import { ToastService } from '@shared/ui/toast.service';

@Component({
  selector: 'app-demo-tools',
  imports: [MatButtonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main id="main" class="grid min-h-dvh place-items-center bg-surface-50 p-6">
      <section class="card max-w-md p-6">
        <h1 class="text-lg font-semibold">Prototype demo tools</h1>
        <p class="mt-2 text-sm text-ink-600">
          Reset demo data re-creates the synthetic dataset (dated relative to today). Anything
          entered during demos is lost.
        </p>
        <div class="mt-5 flex gap-2">
          <button
            mat-flat-button
            type="button"
            class="danger"
            [disabled]="isBusy()"
            (click)="reset()"
          >
            {{ isBusy() ? 'Resetting…' : 'Reset demo data' }}
          </button>
          <a mat-button routerLink="/login">Back to sign in</a>
        </div>
      </section>
    </main>
  `,
  styles: `
    .danger {
      --mat-button-filled-container-color: var(--danger);
    }
  `,
})
export class DemoToolsComponent {
  private readonly api = inject(ApiClient);
  private readonly confirm = inject(ConfirmDialogService);
  private readonly toast = inject(ToastService);
  protected readonly isBusy = signal(false);

  protected reset(): void {
    this.confirm
      .confirm({
        title: 'Reset demo data?',
        message: 'All demo records are replaced with a fresh seed.',
        confirmLabel: 'Reset',
        danger: true,
      })
      .subscribe((ok) => {
        if (!ok) return;
        this.isBusy.set(true);
        this.api
          .post('/__demo/reset')
          .pipe(finalize(() => this.isBusy.set(false)))
          .subscribe({
            next: () => this.toast.success('Demo data reset'),
            error: (e: { message: string }) => this.toast.error(e.message),
          });
      });
  }
}
