/** CO-13 Checkup (A-15): find a registered family member → Fill Appointment prefilled. */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { PATHS } from '@core/config/app-paths';
import { OnlineStatusService } from '@core/util/online-status.service';
import { PatientSearchPanelComponent } from '../appointments/patient-search-panel.component';
import type { PatientHit } from '../appointments/patient-search.service';

@Component({
  selector: 'app-checkup',
  imports: [PatientSearchPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card grid gap-2 p-4">
      <p class="text-sm text-ink-600">
        Search a registered family member by name, contact number or unique code.
      </p>
      <app-patient-search-panel [isOffline]="!online()" (picked)="open($event)" />
    </section>
  `,
})
export class CheckupComponent {
  private readonly router = inject(Router);
  protected readonly online = inject(OnlineStatusService).isOnline;

  protected open(hit: PatientHit): void {
    void this.router.navigate([PATHS.counsellor.appointmentNew], {
      queryParams: { patientId: hit.id },
    });
  }
}
