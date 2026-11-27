/** DR-01 Doctor Home: Pending Patient → DR-02, Attended Cases → DR-03 (attended). */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LucideClipboardCheck, LucideHourglass } from '@lucide/angular';
import { AuthStore } from '@core/auth/auth.store';
import { PATHS } from '@core/config/app-paths';
import { OnlineStatusService } from '@core/util/online-status.service';
import { injectHomeSummary } from '@shared/data/home-summary';
import { ErrorStateComponent } from '@shared/ui/states.component';
import { HomeHeroComponent } from '@shared/ui/home-hero.component';
import { HomeTileComponent } from '@shared/ui/tiles.component';

@Component({
  selector: 'app-doctor-home',
  imports: [HomeHeroComponent, HomeTileComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-home-hero
      [name]="auth.user()?.name ?? ''"
      [greeting]="'Hello, ' + (auth.user()?.name ?? '')"
      [online]="online()"
    />
    @if (summary.error(); as err) {
      <app-error-state [message]="err.message" (retry)="summary.load()" />
    }
    <div class="grid auto-rows-fr gap-3 sm:grid-cols-2">
      <app-home-tile
        label="Pending Patient"
        [icon]="pendingIcon"
        [link]="P.pending"
        [value]="summary.data()?.pendingPatients ?? null"
      />
      <app-home-tile
        label="Attended Cases"
        [icon]="attendedIcon"
        [link]="P.patients"
        [queryParams]="{ status: 'ATTENDED' }"
        [value]="summary.data()?.attendedCases ?? null"
      />
    </div>
  `,
})
export class DoctorHomeComponent {
  protected readonly auth = inject(AuthStore);
  protected readonly online = inject(OnlineStatusService).isOnline;
  protected readonly P = PATHS.doctor;
  protected readonly pendingIcon = LucideHourglass;
  protected readonly attendedIcon = LucideClipboardCheck;
  protected readonly summary = injectHomeSummary('DOCTOR');
}
