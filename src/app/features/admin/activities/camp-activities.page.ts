/** AD-15 Camp Activities: submitted activities from CO-08, image thumbnail → lightbox. */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ACTIVITY_TYPE_LABELS, type ActivityRow } from '@contracts';
import { FieldOpsApi } from '@core/api/operations.api';
import { formatDate } from '@core/util/date';
import { injectPagedList } from '@shared/data/paged-list';
import { CellDefDirective } from '@shared/ui/cell-def.directive';
import type { FilterField } from '@shared/ui/filter-bar.component';
import { LightboxService } from '@shared/ui/lightbox';
import { ListPageComponent } from '@shared/ui/list-page.component';
import { SecureImageComponent } from '@shared/ui/secure-image.component';
import type { TableColumn } from '@shared/ui/table.types';
import { crumbs } from '../ui/admin-crumbs';

@Component({
  selector: 'app-camp-activities-page',
  imports: [ListPageComponent, CellDefDirective, SecureImageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-list-page
      title="Camp Activities List"
      [crumbs]="crumbs"
      [list]="list"
      [columns]="columns"
      [filters]="filters"
      [trackBy]="trackBy"
      exportName="camp-activities.csv"
    >
      <ng-template appCell="image" let-row>
        @if (row.photos[0]; as photo) {
          <button
            type="button"
            class="rounded-lg focus-visible:outline-2"
            [attr.aria-label]="'Open photo of ' + row.topic"
            (click)="lightbox.open(photo.url, row.topic)"
          >
            <app-secure-image
              [src]="photo.url"
              [alt]="row.topic"
              [width]="56"
              [height]="40"
              imgClass="h-10 w-14 rounded-lg object-cover"
            />
          </button>
        } @else {
          —
        }
      </ng-template>
    </app-list-page>
  `,
})
export class CampActivitiesPage {
  private readonly api = inject(FieldOpsApi);
  protected readonly lightbox = inject(LightboxService);
  protected readonly crumbs = crumbs({ label: 'Line Listing' }, { label: 'Camp Activities' });
  protected readonly columns: TableColumn<ActivityRow>[] = [
    { key: 'type', header: 'Activity Type', cell: (r) => ACTIVITY_TYPE_LABELS[r.type] },
    { key: 'name', header: 'Name', cell: (r) => r.createdByName, primary: true },
    { key: 'date', header: 'Activity Date', cell: (r) => formatDate(r.activityDate) },
    { key: 'topic', header: 'Agenda of training', cell: (r) => r.topic },
    {
      key: 'location',
      header: 'Location',
      cell: (r) => [r.villageName, r.districtName, r.stateName].join(', '),
    },
    { key: 'male', header: 'Total Male', cell: (r) => r.totalMale, align: 'end' },
    { key: 'female', header: 'Total Female', cell: (r) => r.totalFemale, align: 'end' },
    { key: 'image', header: 'Image' },
  ];
  protected readonly trackBy = (r: ActivityRow) => r.id;
  protected readonly filters: FilterField[] = [
    { kind: 'location', levels: ['stateId', 'districtId'] },
  ];
  protected readonly list = injectPagedList<ActivityRow>({
    fetch: (q) => this.api.activities(q),
    exportCsv: (q) => this.api.exportActivities(q),
    defaults: { stateId: '', districtId: '' },
  });
}
