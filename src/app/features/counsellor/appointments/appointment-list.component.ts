/** CO-06 Assigned / Not Assigned appointment lists; Not Assigned rows can be assigned to a doctor. */
import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import type { AppointmentRow } from '@contracts';
import { AppointmentsApi } from '@core/api/care.api';
import { formatDate } from '@core/util/date';
import { injectPagedList } from '@shared/data/paged-list';
import { CellDefDirective } from '@shared/ui/cell-def.directive';
import { SearchListComponent } from '@shared/ui/search-list.component';
import { StatusBadgeComponent } from '@shared/ui/status-badge.component';
import { ToastService } from '@shared/ui/toast.service';
import { PersonRowComponent } from '../ui/person-row.component';
import { AssignDoctorDialogComponent } from './assign-doctor.dialog';

@Component({
  selector: 'app-appointment-list',
  imports: [
    SearchListComponent,
    CellDefDirective,
    PersonRowComponent,
    StatusBadgeComponent,
    MatButtonModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 class="mb-2 text-base font-semibold">
      @if (list.filters()['fromDate'] && list.filters()['fromDate'] === list.filters()['toDate']) {
        Appointments on {{ date(list.filters()['fromDate'] ?? '') }}
      } @else {
        {{ list.filters()['assignment'] === 'NOT_ASSIGNED' ? 'Not Assigned' : 'Assigned' }}
        Appointments
      }
      ( Total : {{ list.total() }} )
    </h2>
    <app-search-list
      [list]="list"
      label="Appointments"
      [trackBy]="trackBy"
      placeholder="Search by name or mobile"
    >
      <ng-template appCell="row" let-row>
        <div class="grid gap-1">
          <app-person-row
            [name]="row.patientName"
            [gender]="row.gender"
            [meta]="row.villageName + ' · ' + date(row.appointmentDate)"
            [sub]="row.doctorName ?? 'Doctor not assigned'"
            (selected)="assign(row)"
          >
            <app-status-badge
              [status]="row.assignment === 'NOT_ASSIGNED' ? 'NOT_ASSIGNED' : row.caseStatus"
            />
          </app-person-row>
          @if (row.assignment === 'NOT_ASSIGNED') {
            <button mat-stroked-button type="button" (click)="assign(row)">Assign doctor</button>
          }
        </div>
      </ng-template>
    </app-search-list>
  `,
})
export class AppointmentListComponent {
  private readonly api = inject(AppointmentsApi);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly list = injectPagedList<AppointmentRow>({
    fetch: (q) => this.api.list(q),
    defaults: { assignment: '', q: '', fromDate: '', toDate: '' },
    append: true,
  });
  protected readonly trackBy = (r: AppointmentRow) => r.id;
  protected readonly date = (d: string) => formatDate(d);

  protected assign(row: AppointmentRow): void {
    if (row.assignment !== 'NOT_ASSIGNED') return;
    AssignDoctorDialogComponent.open(this.dialog, row)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updated) => {
        if (!updated) return;
        this.toast.success(`Assigned to ${updated.doctorName ?? 'doctor'}`);
        this.list.load();
      });
  }
}
