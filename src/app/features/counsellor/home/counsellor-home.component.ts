/** CO-01 Counsellor Home: hero + 9 tiles in spec order (A-08 for tiles 7–9). */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import {
  LucideBaby,
  LucideCalendarCheck,
  LucideClipboardCheck,
  LucideHousePlus,
  LucidePill,
  LucideStethoscope,
  LucideTent,
  LucideUsers,
  LucideUserSearch,
} from '@lucide/angular';
import { AuthStore } from '@core/auth/auth.store';
import { PATHS } from '@core/config/app-paths';
import { OnlineStatusService } from '@core/util/online-status.service';
import { injectHomeSummary } from '@shared/data/home-summary';
import { ErrorStateComponent } from '@shared/ui/states.component';
import { HomeHeroComponent } from '@shared/ui/home-hero.component';
import { HomeTileComponent } from '@shared/ui/tiles.component';

@Component({
  selector: 'app-counsellor-home',
  imports: [HomeHeroComponent, HomeTileComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-home-hero [name]="auth.user()?.name ?? ''" role="Counsellor" [online]="online()" />
    @if (summary.error(); as err) {
      <app-error-state [message]="err.message" (retry)="summary.load()" />
    }
    <h2 class="section-title">Today's work</h2>
    <div class="grid auto-rows-fr gap-3 sm:grid-cols-2">
      <app-home-tile
        label="Appointments"
        [icon]="i.appointments"
        [link]="P.appointmentStatus"
        [value]="s()?.appointments ?? null"
      />
      <app-home-tile
        label="Doctor to Address Appointment"
        [icon]="i.doctor"
        [link]="P.doctorCaseStatus"
        [value]="s()?.doctorToAddress ?? null"
      />
      <app-home-tile
        label="Medicine to be Delivered"
        [icon]="i.medicine"
        [link]="P.pharmacistCaseStatus"
        [value]="s()?.medicineToBeDelivered ?? null"
      />
      <app-home-tile
        label="Pending Attendance"
        [icon]="i.attendance"
        [link]="P.attendance"
        [value]="attendance()"
      />
    </div>
    <h2 class="section-title mt-6">Programmes & records</h2>
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <app-home-tile
        label="Nutrition Growth"
        [icon]="i.nutrition"
        [link]="P.nutrition"
        [compact]="true"
      />
      <app-home-tile
        label="Smart Clinic"
        [icon]="i.clinic"
        [link]="P.smartClinic"
        [compact]="true"
      />
      <app-home-tile
        label="Patient List"
        [icon]="i.patients"
        [link]="P.patients"
        [compact]="true"
      />
      <app-home-tile label="Family List" [icon]="i.families" [link]="P.families" [compact]="true" />
      <app-home-tile label="Camp List" [icon]="i.camps" [link]="P.camps" [compact]="true" />
    </div>
  `,
})
export class CounsellorHomeComponent {
  protected readonly auth = inject(AuthStore);
  protected readonly online = inject(OnlineStatusService).isOnline;
  protected readonly P = PATHS.counsellor;
  protected readonly i = {
    appointments: LucideCalendarCheck,
    doctor: LucideStethoscope,
    medicine: LucidePill,
    attendance: LucideClipboardCheck,
    nutrition: LucideBaby,
    clinic: LucideHousePlus,
    patients: LucideUserSearch,
    families: LucideUsers,
    camps: LucideTent,
  };
  protected readonly summary = injectHomeSummary('COUNSELLOR');
  protected readonly s = this.summary.data;
  protected readonly attendance = computed(() =>
    this.s() ? (this.s()?.attendance === 'DONE' ? 'Done' : 'Pending') : null,
  );
}
