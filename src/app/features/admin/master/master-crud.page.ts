/** Generic master CRUD page (AD-14, AD-18…AD-23): list + Add/Edit dialog. No delete (03 §3). */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute } from '@angular/router';
import { LucideDynamicIcon, LucidePencil, LucidePlus } from '@lucide/angular';
import type { MasterEntity, MasterRow } from '@contracts';
import { MasterApi } from '@core/api/people.api';
import { injectPagedList } from '@shared/data/paged-list';
import { injectMediaQuery, MQ } from '@shared/ui/breakpoints';
import { ListPageComponent } from '@shared/ui/list-page.component';
import type { RowAction } from '@shared/ui/table.types';
import { ToastService } from '@shared/ui/toast.service';
import { crumbs } from '../ui/admin-crumbs';
import { MASTER_DESCRIPTORS, type MasterDescriptor } from './master-descriptors';
import { MasterFormDialog, type MasterFormData } from './master-form.dialog';

@Component({
  selector: 'app-master-crud-page',
  imports: [ListPageComponent, MatButtonModule, LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-list-page
      [title]="d().title + ' List'"
      [crumbs]="crumbs()"
      [list]="list"
      [columns]="d().columns"
      [filters]="d().filters"
      [actions]="actions"
      [trackBy]="trackBy"
      [exportName]="d().entity + '.csv'"
      (action)="openForm($event.row)"
    >
      <button pageActions mat-flat-button type="button" (click)="openForm(null)">
        <svg [lucideIcon]="plusIcon" [size]="16" class="mr-1 inline"></svg>Add {{ d().singular }}
      </button>
    </app-list-page>
  `,
})
export class MasterCrudPage {
  private readonly api = inject(MasterApi);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);
  private readonly isPhone = injectMediaQuery(MQ.PHONE);
  /** From route data (one route per entity, so each entity gets its own instance). Read from the
   * snapshot because the list loads during construction, before component inputs are bound. */
  private readonly entityKey = inject(ActivatedRoute).snapshot.data['entity'] as MasterEntity;
  protected readonly entity = () => this.entityKey;
  protected readonly plusIcon = LucidePlus;
  protected readonly d = computed(() => MASTER_DESCRIPTORS[this.entity()] as MasterDescriptor);
  protected readonly crumbs = computed(() =>
    crumbs({ label: this.d().section }, { label: this.d().title }),
  );
  protected readonly actions: RowAction<MasterRow>[] = [
    { id: 'edit', label: 'Edit', icon: LucidePencil },
  ];
  protected readonly trackBy = (r: MasterRow) => r.id;
  protected readonly list = injectPagedList<MasterRow>({
    fetch: (q) => this.api.list(this.entity(), q),
    exportCsv: (q) => this.api.export(this.entity(), q),
    defaults: { q: '', stateId: '', districtId: '', blockId: '' },
  });

  protected openForm(row: MasterRow | null): void {
    const phone = this.isPhone();
    this.dialog
      .open<MasterFormDialog, MasterFormData, MasterRow>(MasterFormDialog, {
        data: { descriptor: this.d(), row },
        width: phone ? '100vw' : '480px',
        maxWidth: phone ? '100vw' : '94vw',
        height: phone ? '100dvh' : undefined,
      })
      .afterClosed()
      .subscribe((saved) => {
        if (!saved) return;
        this.toast.success(`${this.d().singular} ${row ? 'updated' : 'added'}`);
        this.list.load();
      });
  }
}
