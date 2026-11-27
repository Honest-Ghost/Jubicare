/** AD-02 Patient List. */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { LucideEye } from '@lucide/angular';
import type { PatientRow } from '@contracts';
import { PatientsApi } from '@core/api/people.api';
import { PATHS } from '@core/config/app-paths';
import { injectPagedList } from '@shared/data/paged-list';
import type { FilterField } from '@shared/ui/filter-bar.component';
import { ListPageComponent } from '@shared/ui/list-page.component';
import type { RowAction } from '@shared/ui/table.types';
import { crumbs } from '../ui/admin-crumbs';
import { PATIENT_COLUMNS } from './patient-columns';

@Component({
  selector: 'app-patient-list-page',
  imports: [ListPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-list-page
    title="Patient List"
    [crumbs]="crumbs"
    [list]="list"
    [columns]="columns"
    [filters]="filters"
    [actions]="actions"
    [trackBy]="trackBy"
    exportName="patients.csv"
    (action)="open($event.row)"
  />`,
})
export class PatientListPage {
  private readonly api = inject(PatientsApi);
  private readonly router = inject(Router);
  protected readonly crumbs = crumbs({ label: 'Patient List' });
  protected readonly columns = PATIENT_COLUMNS;
  protected readonly actions: RowAction<PatientRow>[] = [
    { id: 'view', label: 'View patient', icon: LucideEye },
  ];
  protected readonly trackBy = (r: PatientRow) => r.id;
  protected readonly filters: FilterField[] = [
    { kind: 'location', levels: ['stateId', 'districtId'] },
    { kind: 'text', key: 'q', label: 'Name' },
    { kind: 'date', key: 'fromDate', label: 'From Date' },
    { kind: 'date', key: 'toDate', label: 'To Date' },
  ];
  protected readonly list = injectPagedList<PatientRow>({
    fetch: (q) => this.api.list(q),
    exportCsv: (q) => this.api.export(q),
    defaults: { stateId: '', districtId: '', q: '', fromDate: '', toDate: '' },
  });

  protected open(row: PatientRow): void {
    void this.router.navigate([PATHS.admin.patients, row.id]);
  }
}
