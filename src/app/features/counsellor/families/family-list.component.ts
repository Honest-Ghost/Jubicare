/** CO-02 Family List: search, Bluetooth status, rows → read-only summary, "+" → CO-03. */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import type { FamilyRow } from '@contracts';
import { FamiliesApi } from '@core/api/people.api';
import { PATHS } from '@core/config/app-paths';
import { injectPagedList } from '@shared/data/paged-list';
import { BluetoothStatusComponent } from '@shared/forms/bluetooth-status.component';
import { CellDefDirective } from '@shared/ui/cell-def.directive';
import { SearchListComponent } from '@shared/ui/search-list.component';
import { FabComponent } from '../ui/fab.component';
import { PersonRowComponent } from '../ui/person-row.component';
import { FamilySummaryDialogComponent } from './family-summary.dialog';

@Component({
  selector: 'app-family-list',
  imports: [
    SearchListComponent,
    CellDefDirective,
    PersonRowComponent,
    BluetoothStatusComponent,
    FabComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mb-2 flex justify-end"><app-bluetooth-status /></div>
    <app-search-list
      [list]="list"
      label="Families"
      [trackBy]="trackBy"
      placeholder="Search head, contact or unique code"
      emptyHint="Register a family with the + button."
    >
      <ng-template appCell="row" let-row>
        <app-person-row
          [name]="row.headName"
          gender="OTHER"
          [meta]="row.villageName + ' · ' + row.contactNo"
          [sub]="row.uniqueCode"
          (selected)="open(row)"
        >
          <span class="rounded-full bg-brand-50 px-2 py-0.5 font-semibold text-brand-700"
            >{{ row.totalMembers }} members</span
          >
        </app-person-row>
      </ng-template>
    </app-search-list>
    <app-fab [link]="newLink" label="Register family" />
  `,
})
export class FamilyListComponent {
  private readonly api = inject(FamiliesApi);
  private readonly dialog = inject(MatDialog);
  protected readonly newLink = PATHS.counsellor.familyNew;
  protected readonly list = injectPagedList<FamilyRow>({
    fetch: (q) => this.api.list(q),
    defaults: { q: '' },
    append: true,
  });
  protected readonly trackBy = (r: FamilyRow) => r.id;

  protected open(row: FamilyRow): void {
    this.dialog.open(FamilySummaryDialogComponent, { data: row, width: '420px', maxWidth: '94vw' });
  }
}
