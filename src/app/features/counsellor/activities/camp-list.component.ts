/** CO-09 Camp List: the counsellor's own activities (A-14); drafts open for editing; "+" → CO-08. */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ACTIVITY_TYPE_LABELS, type ActivityRow } from '@contracts';
import { FieldOpsApi } from '@core/api/operations.api';
import { PATHS } from '@core/config/app-paths';
import { formatDate } from '@core/util/date';
import { injectPagedList } from '@shared/data/paged-list';
import { CellDefDirective } from '@shared/ui/cell-def.directive';
import { SearchListComponent } from '@shared/ui/search-list.component';
import { StatusBadgeComponent } from '@shared/ui/status-badge.component';
import { FabComponent } from '../ui/fab.component';

@Component({
  selector: 'app-camp-list',
  imports: [SearchListComponent, CellDefDirective, StatusBadgeComponent, FabComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-search-list
      [list]="list"
      label="Camps"
      [trackBy]="trackBy"
      placeholder="Search by topic"
      emptyHint="Record a camp activity with the + button."
    >
      <ng-template appCell="row" let-row>
        <button
          type="button"
          class="card flex w-full items-start justify-between gap-3 p-3 text-left"
          (click)="open(row)"
          [attr.aria-label]="row.topic"
        >
          <span class="min-w-0">
            <span class="block text-xs font-semibold uppercase tracking-wide text-brand-600">{{
              types[row.type]
            }}</span>
            <span class="block truncate text-[15px] font-semibold">{{ row.topic }}</span>
            <span class="block text-sm text-ink-600"
              >{{ row.villageName }} · {{ date(row.activityDate) }}</span
            >
            <span class="block text-xs text-ink-600"
              >Male {{ row.totalMale }} · Female {{ row.totalFemale }}</span
            >
          </span>
          <app-status-badge [status]="row.status" />
        </button>
      </ng-template>
    </app-search-list>
    <app-fab [link]="newLink" label="Add activity" tone="green" />
  `,
})
export class CampListComponent {
  private readonly api = inject(FieldOpsApi);
  private readonly router = inject(Router);
  protected readonly newLink = PATHS.counsellor.activityNew;
  protected readonly types: Readonly<Record<string, string>> = ACTIVITY_TYPE_LABELS;
  protected readonly list = injectPagedList<ActivityRow>({
    fetch: (q) => this.api.activities(q),
    defaults: { q: '' },
    append: true,
  });
  protected readonly trackBy = (r: ActivityRow) => r.id;
  protected readonly date = (d: string) => formatDate(d);

  protected open(row: ActivityRow): void {
    void this.router.navigate(['/counsellor/activities', row.id, 'edit']);
  }
}
