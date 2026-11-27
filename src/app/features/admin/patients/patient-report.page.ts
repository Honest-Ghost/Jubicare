/** AD-24 Patient Report: AD-02 columns + Aadhaar No. (only endpoint returning it, A-07); no actions. */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import type { PatientReportRow } from '@contracts';
import { PatientsApi } from '@core/api/people.api';
import { injectPagedList } from '@shared/data/paged-list';
import type { FilterField } from '@shared/ui/filter-bar.component';
import { ListPageComponent } from '@shared/ui/list-page.component';
import type { TableColumn } from '@shared/ui/table.types';
import { crumbs } from '../ui/admin-crumbs';
import { PATIENT_COLUMNS } from './patient-columns';

@Component({
  selector: 'app-patient-report-page',
  imports: [ListPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-list-page
    title="Patient Report"
    [crumbs]="crumbs"
    [list]="list"
    [columns]="columns"
    [filters]="filters"
    [trackBy]="trackBy"
    exportName="patient-report.csv"
  />`,
})
export class PatientReportPage {
  private readonly api = inject(PatientsApi);
  protected readonly crumbs = crumbs({ label: 'Report' }, { label: 'Patient Report' });
  protected readonly columns: readonly TableColumn<PatientReportRow>[] = [
    ...(PATIENT_COLUMNS as readonly TableColumn<PatientReportRow>[]),
    { key: 'nationalId', header: 'Aadhaar No.', cell: (r) => r.nationalId },
  ];
  protected readonly trackBy = (r: PatientReportRow) => r.id;
  protected readonly filters: FilterField[] = [
    { kind: 'location', levels: ['stateId', 'districtId', 'blockId'] },
    { kind: 'date', key: 'fromDate', label: 'From Date' },
    { kind: 'date', key: 'toDate', label: 'To Date' },
  ];
  protected readonly list = injectPagedList<PatientReportRow>({
    fetch: (q) => this.api.report(q),
    exportCsv: (q) => this.api.exportReport(q),
    defaults: { stateId: '', districtId: '', blockId: '', fromDate: '', toDate: '' },
  });
}
