/** Read-only patient summary (CO-04 row tap) with "Book appointment" → CO-05 prefilled. */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { Router } from '@angular/router';
import { GENDER_LABELS } from '@contracts';
import { PatientsApi } from '@core/api/people.api';
import { PATHS } from '@core/config/app-paths';
import { formatDate } from '@core/util/date';
import { injectLoadable } from '@shared/data/loadable';
import { ErrorStateComponent, SkeletonComponent } from '@shared/ui/states.component';
import { StatusBadgeComponent } from '@shared/ui/status-badge.component';

@Component({
  selector: 'app-patient-summary-dialog',
  imports: [
    MatDialogModule,
    MatButtonModule,
    SkeletonComponent,
    ErrorStateComponent,
    StatusBadgeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>{{ patient.data()?.name ?? 'Patient' }}</h2>
    <mat-dialog-content>
      @if (patient.error(); as err) {
        <app-error-state [message]="err.message" (retry)="patient.load()" />
      } @else if (patient.data(); as p) {
        <dl class="grid gap-2 text-sm">
          @for (l of lines(); track l[0]) {
            <div class="grid grid-cols-[120px_1fr] gap-2">
              <dt class="text-ink-600">{{ l[0] }}</dt>
              <dd class="m-0">{{ l[1] }}</dd>
            </div>
          }
        </dl>
        @if (p.latestCase; as c) {
          <p class="mt-4 text-sm font-semibold">Latest visit · {{ date(c.appointmentDate) }}</p>
          <div class="mt-1 flex flex-wrap gap-2 text-sm">
            <app-status-badge [status]="c.caseStatus" />
            @if (c.deliveryStatus !== 'NONE') {
              <app-status-badge [status]="c.deliveryStatus" />
            }
          </div>
          <p class="mt-1 text-sm text-ink-600">{{ c.doctorName ?? 'Doctor not assigned' }}</p>
        }
      } @else {
        <app-skeleton [rows]="5" />
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Close</button>
      <button mat-flat-button type="button" [disabled]="!patient.data()" (click)="book()">
        Book appointment
      </button>
    </mat-dialog-actions>
  `,
})
export class PatientSummaryDialogComponent {
  private readonly id = inject<string>(MAT_DIALOG_DATA);
  private readonly api = inject(PatientsApi);
  private readonly router = inject(Router);
  private readonly ref = inject(MatDialogRef);
  protected readonly patient = injectLoadable(() => this.api.detail(this.id));
  protected readonly date = (d: string) => formatDate(d, 'PROFILE');
  protected readonly lines = computed<[string, string][]>(() => {
    const p = this.patient.data();
    if (!p) return [];
    return [
      ['Patient ID', p.displayId],
      ['Unique Code', p.uniqueCode ?? 'NA'],
      ['Gender', GENDER_LABELS[p.gender]],
      ['Age', p.ageYears === null ? 'NA' : `${p.ageYears} years`],
      ['Contact', p.contactNo ?? 'NA'],
      ['Village', `${p.villageName}, ${p.blockName}`],
    ];
  });

  static open(dialog: MatDialog, patientId: string): void {
    dialog.open(PatientSummaryDialogComponent, {
      data: patientId,
      width: '440px',
      maxWidth: '94vw',
    });
  }

  protected book(): void {
    this.ref.close();
    void this.router.navigate([PATHS.counsellor.appointmentNew], {
      queryParams: { patientId: this.id },
    });
  }
}
