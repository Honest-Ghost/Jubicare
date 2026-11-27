/** AD-16 Pregnant Women (read-only list, A-06). */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { LucideEye } from '@lucide/angular';
import type { PregnantRow } from '@contracts';
import { FieldOpsApi } from '@core/api/operations.api';
import { PATHS } from '@core/config/app-paths';
import { formatDate } from '@core/util/date';
import { injectPagedList } from '@shared/data/paged-list';
import type { FilterField } from '@shared/ui/filter-bar.component';
import { ListPageComponent } from '@shared/ui/list-page.component';
import type { RowAction, TableColumn } from '@shared/ui/table.types';
import { crumbs } from '../ui/admin-crumbs';

@Component({
  selector: 'app-pregnant-women-page',
  imports: [ListPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-list-page
    title="Pregnant Women List"
    [crumbs]="crumbs"
    [list]="list"
    [columns]="columns"
    [filters]="filters"
    [actions]="actions"
    [trackBy]="trackBy"
    exportName="pregnant-women.csv"
    (action)="open($event.row)"
  />`,
})
export class PregnantWomenPage {
  private readonly api = inject(FieldOpsApi);
  private readonly router = inject(Router);
  protected readonly crumbs = crumbs({ label: 'Programs' }, { label: 'Pregnant Women' });
  protected readonly columns: TableColumn<PregnantRow>[] = [
    { key: 'displayId', header: 'Patient ID', cell: (r) => r.displayId },
    { key: 'name', header: 'Name', cell: (r) => r.name, primary: true, avatar: true },
    { key: 'date', header: 'Appointment Date', cell: (r) => formatDate(r.appointmentDate) },
    { key: 'address', header: 'Address', cell: (r) => r.address },
    { key: 'symptoms', header: 'Symptoms', chips: (r) => r.symptoms },
    { key: 'diseases', header: 'Disease', chips: (r) => r.diseases },
    { key: 'medicines', header: 'Medicine', chips: (r) => r.medicines },
    { key: 'contact', header: 'Contact No.', cell: (r) => r.contactNo },
    { key: 'addedBy', header: 'Added By', cell: (r) => r.addedBy },
  ];
  protected readonly actions: RowAction<PregnantRow>[] = [
    { id: 'view', label: 'View patient', icon: LucideEye },
  ];
  protected readonly trackBy = (r: PregnantRow) => r.id;
  protected readonly filters: FilterField[] = [
    { kind: 'location', levels: ['stateId', 'districtId'] },
    { kind: 'text', key: 'q', label: 'Name' },
  ];
  protected readonly list = injectPagedList<PregnantRow>({
    fetch: (q) => this.api.pregnant(q),
    exportCsv: (q) => this.api.exportPregnant(q),
    defaults: { stateId: '', districtId: '', q: '' },
  });

  protected open(row: PregnantRow): void {
    void this.router.navigate([PATHS.admin.patients, row.patientId]);
  }
}
