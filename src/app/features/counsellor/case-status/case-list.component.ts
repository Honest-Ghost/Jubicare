/** Filtered case list for CO-14 (cases by status) and CO-15 (deliveries by status). */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CasesApi, DispensingApi } from '@core/api/care.api';
import { formatDate } from '@core/util/date';
import { injectPagedList } from '@shared/data/paged-list';
import { CellDefDirective } from '@shared/ui/cell-def.directive';
import { SearchListComponent } from '@shared/ui/search-list.component';
import { StatusBadgeComponent } from '@shared/ui/status-badge.component';
import { PersonRowComponent } from '../ui/person-row.component';
import {
  CASE_STATUS_SCREENS,
  fetchCaseViews,
  type CaseSource,
  type CaseView,
} from './case-status.config';

@Component({
  selector: 'app-case-list',
  imports: [SearchListComponent, CellDefDirective, PersonRowComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 class="mb-2 text-base font-semibold">{{ title() }} ( Total : {{ list.total() }} )</h2>
    <app-search-list [list]="list" [label]="title()" [trackBy]="trackBy">
      <ng-template appCell="row" let-row>
        <app-person-row
          [name]="row.patientName"
          [gender]="row.gender"
          [meta]="row.villageName + ' · ' + date(row.date)"
          [sub]="row.doctorName ?? ''"
        >
          <app-status-badge [status]="row.status" />
        </app-person-row>
      </ng-template>
    </app-search-list>
  `,
})
export class CaseListComponent {
  private readonly cases = inject(CasesApi);
  private readonly dispensing = inject(DispensingApi);
  private readonly source = (inject(ActivatedRoute).snapshot.queryParamMap.get('source') ===
  'dispensing'
    ? 'dispensing'
    : 'cases') as CaseSource;
  protected readonly list = injectPagedList<CaseView>({
    fetch: (q) => fetchCaseViews(this.source, this.cases, this.dispensing, q),
    defaults: { source: this.source, status: '', q: '' },
    append: true,
  });
  protected readonly title = computed(
    () =>
      CASE_STATUS_SCREENS[this.source].listTitle[this.list.filters()['status'] ?? ''] ?? 'Cases',
  );
  protected readonly trackBy = (r: CaseView) => r.id;
  protected readonly date = (d: string) => formatDate(d);
}
