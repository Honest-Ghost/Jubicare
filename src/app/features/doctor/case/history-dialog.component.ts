/** "View Patient Previous History" dialog (DR-04): date, symptoms, disease, medicines, remarks. */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { PatientsApi } from '@core/api/people.api';
import { formatDate } from '@core/util/date';
import { injectLoadable } from '@shared/data/loadable';
import {
  EmptyStateComponent,
  ErrorStateComponent,
  SkeletonComponent,
} from '@shared/ui/states.component';

@Component({
  selector: 'app-history-dialog',
  imports: [
    MatDialogModule,
    MatButtonModule,
    EmptyStateComponent,
    ErrorStateComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>Previous History · {{ data.name }}</h2>
    <mat-dialog-content>
      @switch (history.status()) {
        @case ('error') {
          <app-error-state [message]="history.error()?.message ?? ''" (retry)="history.load()" />
        }
        @case ('success') {
          <ol class="grid gap-3" aria-label="Previous appointments">
            @for (h of history.data(); track h.appointmentId) {
              <li class="rounded-xl border border-line p-3 text-sm">
                <p class="font-semibold text-brand-700">
                  {{ date(h.appointmentDate) }} · {{ h.doctorName ?? 'Not assigned' }}
                </p>
                <p>
                  <span class="text-ink-600">Symptoms:</span> {{ h.symptoms.join(', ') || 'NA' }}
                </p>
                <p>
                  <span class="text-ink-600">Disease:</span> {{ h.diseases.join(', ') || 'NA' }}
                </p>
                <p><span class="text-ink-600">Medicines:</span> {{ meds(h.medicines) || 'NA' }}</p>
                <p><span class="text-ink-600">Remarks:</span> {{ h.doctorRemarks || 'NA' }}</p>
              </li>
            } @empty {
              <li><app-empty-state title="No previous visits" /></li>
            }
          </ol>
        }
        @default {
          <app-skeleton [rows]="4" [height]="40" />
        }
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end"
      ><button mat-button type="button" mat-dialog-close cdkFocusInitial>
        Close
      </button></mat-dialog-actions
    >
  `,
})
export class HistoryDialogComponent {
  protected readonly data = inject<{ patientId: string; name: string }>(MAT_DIALOG_DATA);
  private readonly api = inject(PatientsApi);
  protected readonly history = injectLoadable(() => this.api.history(this.data.patientId));
  protected readonly date = (d: string) => formatDate(d, 'PROFILE');
  protected meds(lines: { name: string; quantity: number }[]): string {
    return lines.map((l) => `${l.name} × ${l.quantity}`).join(', ');
  }
}
