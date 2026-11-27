/** DR-03 Patient List: search + Pending | Attended (mirrored in URL `status`), optional district filter. */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import type { CaseRow } from '@contracts';
import { CasesApi } from '@core/api/care.api';
import { injectPagedList, type FilterValues } from '@shared/data/paged-list';
import { CellDefDirective } from '@shared/ui/cell-def.directive';
import { SearchListComponent } from '@shared/ui/search-list.component';
import { CaseRowComponent } from '../ui/case-row.component';

@Component({
  selector: 'app-doctor-patients',
  imports: [MatButtonToggleModule, SearchListComponent, CellDefDirective, CaseRowComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-button-toggle-group
      class="mb-3 w-full"
      [value]="status()"
      (change)="list.applyFilters({ status: $event.value })"
      aria-label="Case status"
      hideSingleSelectionIndicator
    >
      <mat-button-toggle value="PENDING" class="flex-1">Pending</mat-button-toggle>
      <mat-button-toggle value="ATTENDED" class="flex-1">Attended</mat-button-toggle>
    </mat-button-toggle-group>
    @if (list.filters()['districtId']) {
      <button
        type="button"
        class="mb-2 rounded-full bg-accent-50 px-3 py-1 text-sm font-medium text-brand-700"
        (click)="list.applyFilters({ districtId: '' })"
      >
        District filter on · Clear ×
      </button>
    }
    <app-search-list [list]="list" label="Patients" [trackBy]="trackBy" emptyTitle="No cases found">
      <ng-template appCell="row" let-row><app-case-row [row]="asRow(row)" /></ng-template>
    </app-search-list>
  `,
})
export class DoctorPatientsComponent {
  private readonly api = inject(CasesApi);
  protected readonly list = injectPagedList<CaseRow, FilterValues>({
    fetch: (q) => this.api.list(q),
    defaults: { q: '', status: 'PENDING', districtId: '' },
    append: true,
  });
  protected readonly status = computed(() => this.list.filters()['status'] || 'PENDING');
  protected readonly trackBy = (r: CaseRow) => r.id;
  protected asRow(row: unknown): CaseRow {
    return row as CaseRow;
  }
}
