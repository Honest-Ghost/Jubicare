/** Read-only family summary (CO-02 row tap, A-09). */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import type { FamilyRow } from '@contracts';
import { formatDate } from '@core/util/date';

@Component({
  selector: 'app-family-summary-dialog',
  imports: [MatDialogModule, MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>{{ f.headName }}</h2>
    <mat-dialog-content>
      <dl class="grid gap-2 text-sm">
        @for (l of lines; track l[0]) {
          <div class="grid grid-cols-[130px_1fr] gap-2">
            <dt class="text-ink-600">{{ l[0] }}</dt>
            <dd class="m-0">{{ l[1] }}</dd>
          </div>
        }
      </dl>
    </mat-dialog-content>
    <mat-dialog-actions align="end"
      ><button mat-button type="button" mat-dialog-close cdkFocusInitial>
        Close
      </button></mat-dialog-actions
    >
  `,
})
export class FamilySummaryDialogComponent {
  protected readonly f = inject<FamilyRow>(MAT_DIALOG_DATA);
  protected readonly lines: [string, string][] = [
    ['Unique Code', this.f.uniqueCode],
    ['Contact Number', this.f.contactNo],
    ['Village', `${this.f.villageName}, ${this.f.blockName}`],
    ['Family Members', String(this.f.totalMembers)],
    ['Registered on', formatDate(this.f.createdAt, 'PROFILE')],
  ];
}
