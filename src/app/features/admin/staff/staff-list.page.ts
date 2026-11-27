/** AD-05 / AD-08 / AD-11 staff list (one component, role from route data). */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideDynamicIcon,
  LucideEye,
  LucideLock,
  LucidePencil,
  LucidePlus,
} from '@lucide/angular';
import type { StaffRoleSlug, StaffRow } from '@contracts';
import { StaffApi } from '@core/api/people.api';
import { injectPagedList } from '@shared/data/paged-list';
import { ListPageComponent } from '@shared/ui/list-page.component';
import type { RowAction, RowActionEvent } from '@shared/ui/table.types';
import { crumbs } from '../ui/admin-crumbs';
import { ResetPasswordDialog, type ResetPasswordData } from './reset-password.dialog';
import { STAFF_CONFIG } from './staff-config';

@Component({
  selector: 'app-staff-list-page',
  imports: [ListPageComponent, MatButtonModule, RouterLink, LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-list-page
      [title]="cfg.title + ' List'"
      [crumbs]="crumbs"
      [list]="list"
      [columns]="cfg.listColumns"
      [filters]="cfg.listFilters"
      [actions]="actions"
      [trackBy]="trackBy"
      [exportName]="cfg.slug + '.csv'"
      (action)="onAction($event)"
    >
      <a pageActions mat-flat-button [routerLink]="[cfg.basePath, 'new']"
        ><svg [lucideIcon]="plusIcon" [size]="16" class="mr-1 inline"></svg>Add {{ cfg.title }}</a
      >
    </app-list-page>
  `,
})
export class StaffListPage {
  private readonly api = inject(StaffApi);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  protected readonly cfg =
    STAFF_CONFIG[inject(ActivatedRoute).snapshot.data['role'] as StaffRoleSlug];
  protected readonly plusIcon = LucidePlus;
  protected readonly crumbs = crumbs({ label: 'Line Listing' }, { label: this.cfg.title });
  protected readonly trackBy = (r: StaffRow) => r.id;
  protected readonly actions: RowAction<StaffRow>[] = [
    { id: 'view', label: 'View', icon: LucideEye },
    { id: 'edit', label: 'Edit', icon: LucidePencil },
    ...(this.cfg.canResetPassword
      ? [{ id: 'reset', label: 'Reset password', icon: LucideLock }]
      : []),
  ];
  protected readonly list = injectPagedList<StaffRow>({
    fetch: (q) => this.api.list(this.cfg.slug, q),
    exportCsv: (q) => this.api.export(this.cfg.slug, q),
    defaults: { stateId: '', districtId: '', q: '', status: '' },
  });

  protected onAction(e: RowActionEvent<StaffRow>): void {
    if (e.id === 'view') void this.router.navigate([this.cfg.basePath, e.row.id]);
    if (e.id === 'edit') void this.router.navigate([this.cfg.basePath, e.row.id, 'edit']);
    if (e.id === 'reset') {
      this.dialog.open<ResetPasswordDialog, ResetPasswordData>(ResetPasswordDialog, {
        data: { role: this.cfg.slug, id: e.row.id, name: e.row.fullName },
        width: '420px',
        maxWidth: '94vw',
      });
    }
  }
}
