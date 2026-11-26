/** SH-04 Download Master Data: progress, last-synced time, success/failure toast (01 §5). */
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { LucideDatabaseZap, LucideDynamicIcon } from '@lucide/angular';
import { toApiError } from '@core/api/api-error';
import { OfflineSyncService } from '@core/offline/offline-sync.service';
import { formatDateTime } from '@core/util/date';
import { OnlineStatusService } from '@core/util/online-status.service';
import { ToastService } from '@shared/ui/toast.service';

@Component({
  selector: 'app-master-sync',
  imports: [MatButtonModule, MatProgressBarModule, LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card grid gap-4 p-5 text-center">
      <span
        class="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand-50 text-brand-600"
        ><svg [lucideIcon]="icon" [size]="30"></svg
      ></span>
      <div>
        <h2 class="text-lg font-semibold">Download Master Data</h2>
        <p class="mt-1 text-sm text-ink-600">
          Saves locations, diseases, symptoms, medicines and your patients on this device so you can
          search them offline.
        </p>
      </div>
      <p class="text-sm">
        <span class="text-ink-600">Last synced:</span> <strong>{{ lastSynced() }}</strong>
      </p>
      @if (sync.progress(); as p) {
        <div class="grid gap-1 text-left" role="status" aria-live="polite">
          <mat-progress-bar mode="determinate" [value]="p.percent" aria-label="Download progress" />
          <span class="text-xs text-ink-600">{{ p.step }} · {{ p.percent }}%</span>
        </div>
      }
      <button
        mat-flat-button
        type="button"
        class="h-12"
        [disabled]="isBusy() || !online()"
        (click)="run()"
      >
        {{ online() ? (isBusy() ? 'Downloading…' : 'Download now') : "You're offline" }}
      </button>
    </section>
  `,
})
export class MasterSyncComponent {
  protected readonly sync = inject(OfflineSyncService);
  private readonly toast = inject(ToastService);
  protected readonly online = inject(OnlineStatusService).isOnline;
  protected readonly icon = LucideDatabaseZap;
  protected readonly isBusy = signal(false);
  protected readonly lastSynced = computed(() =>
    this.sync.lastSyncedAt() ? formatDateTime(this.sync.lastSyncedAt()) : 'Never',
  );

  protected async run(): Promise<void> {
    this.isBusy.set(true);
    try {
      await this.sync.syncAll();
      this.toast.success('Master data downloaded');
    } catch (e) {
      this.toast.error(toApiError(e).message);
    } finally {
      this.isBusy.set(false);
    }
  }
}
