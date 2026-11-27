/** CO-04 Patient List: search by name; avatar, Name, Age, Village, gender + date chip; tap → summary. */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { GENDER_LABELS, type PatientRow } from '@contracts';
import { PatientsApi } from '@core/api/people.api';
import { injectPagedList } from '@shared/data/paged-list';
import { CellDefDirective } from '@shared/ui/cell-def.directive';
import { DateChipComponent } from '@shared/ui/display.components';
import { SearchListComponent } from '@shared/ui/search-list.component';
import { PersonRowComponent } from '../ui/person-row.component';
import { PatientSummaryDialogComponent } from './patient-summary.dialog';

@Component({
  selector: 'app-patient-list',
  imports: [SearchListComponent, CellDefDirective, PersonRowComponent, DateChipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-search-list
      [list]="list"
      label="Patients"
      [trackBy]="trackBy"
      placeholder="Search by name"
    >
      <ng-template appCell="row" let-row>
        <app-person-row
          [name]="row.name"
          [gender]="row.gender"
          [meta]="'Age : ' + (row.ageYears ?? 'NA')"
          [sub]="row.villageName"
          (selected)="open(row.id)"
        >
          <span class="font-medium text-ink-600">{{ genders[row.gender] }}</span>
          <app-date-chip [date]="row.latestAppointmentDate ?? row.createdAt" />
        </app-person-row>
      </ng-template>
    </app-search-list>
  `,
})
export class PatientListComponent {
  private readonly api = inject(PatientsApi);
  private readonly dialog = inject(MatDialog);
  protected readonly genders: Readonly<Record<string, string>> = GENDER_LABELS;
  protected readonly list = injectPagedList<PatientRow>({
    fetch: (q) => this.api.list(q),
    defaults: { q: '' },
    append: true,
  });
  protected readonly trackBy = (r: PatientRow) => r.id;

  protected open(id: string): void {
    PatientSummaryDialogComponent.open(this.dialog, id);
  }
}
