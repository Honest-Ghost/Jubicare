/** Previous visits list (date, symptoms, diseases, medicines, remarks) from PatientsApi.history. */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { PatientHistoryItem } from '@contracts';
import { formatDate } from '@core/util/date';
import type { Loadable } from '@shared/data/loadable';
import { StatusBadgeComponent } from '@shared/ui/status-badge.component';
import {
  EmptyStateComponent,
  ErrorStateComponent,
  SkeletonComponent,
} from '@shared/ui/states.component';

@Component({
  selector: 'app-patient-visits',
  imports: [StatusBadgeComponent, EmptyStateComponent, ErrorStateComponent, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loadable().error(); as err) {
      <app-error-state [message]="err.message" (retry)="loadable().load()" />
    } @else if (loadable().data(); as visits) {
      <ol class="grid gap-3">
        @for (v of visits; track v.appointmentId) {
          <li class="rounded-xl border border-line p-3 text-sm">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <strong>{{ fmt(v.appointmentDate, 'PROFILE') }}</strong><app-status-badge
                [status]="v.caseStatus"
              />
            </div>
            <p class="mt-1"><span class="text-ink-600">Doctor:</span> {{ v.doctorName ?? 'NA' }}</p>
            <p><span class="text-ink-600">Symptoms:</span> {{ v.symptoms.join(', ') || 'NA' }}</p>
            <p><span class="text-ink-600">Disease:</span> {{ v.diseases.join(', ') || 'NA' }}</p>
            <p><span class="text-ink-600">Medicines:</span> {{ meds(v) || 'NA' }}</p>
            @if (v.doctorRemarks) {
              <p><span class="text-ink-600">Remarks:</span> {{ v.doctorRemarks }}</p>
            }
          </li>
        } @empty {
          <app-empty-state title="No previous visits" />
        }
      </ol>
    } @else {
      <app-skeleton [rows]="4" />
    }
  `,
})
export class PatientVisitsComponent {
  readonly loadable = input.required<Loadable<PatientHistoryItem[]>>();
  protected readonly fmt = formatDate;
  protected meds(v: PatientHistoryItem): string {
    return v.medicines.map((m) => `${m.name} × ${m.quantity}`).join(', ');
  }
}
