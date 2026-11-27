/** DR-05 Case recap: Appointment on, Disease, Remarks, Medicine | Quantity. Inline or as a dialog. */
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import type { CaseDetail } from '@contracts';
import { formatDate } from '@core/util/date';

@Component({
  selector: 'app-case-recap',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dl class="grid gap-2 text-sm">
      <div class="grid grid-cols-[130px_1fr] gap-2">
        <dt class="text-ink-600">Appointment on</dt>
        <dd class="m-0 font-medium">{{ date(detail().appointmentDate) }}</dd>
      </div>
      <div class="grid grid-cols-[130px_1fr] gap-2">
        <dt class="text-ink-600">Disease</dt>
        <dd class="m-0">{{ diseases() || 'NA' }}</dd>
      </div>
      <div class="grid grid-cols-[130px_1fr] gap-2">
        <dt class="text-ink-600">Remarks by Doctor</dt>
        <dd class="m-0">{{ detail().doctorRemarks || 'NA' }}</dd>
      </div>
    </dl>
    <table class="mt-4 w-full border-collapse text-sm">
      <caption class="sr-only">
        Prescribed medicines
      </caption>
      <thead>
        <tr class="bg-surface-50">
          <th scope="col" class="border border-line px-3 py-2 text-left">Medicine</th>
          <th scope="col" class="border border-line px-3 py-2 text-right">Quantity</th>
        </tr>
      </thead>
      <tbody>
        @for (l of detail().prescription; track l.medicineId) {
          <tr>
            <td class="border border-line px-3 py-2">{{ l.medicineName }}</td>
            <td class="border border-line px-3 py-2 text-right">{{ l.quantity }}</td>
          </tr>
        } @empty {
          <tr>
            <td colspan="2" class="border border-line px-3 py-2 text-center text-ink-600">
              No medicine prescribed
            </td>
          </tr>
        }
      </tbody>
    </table>
  `,
})
export class CaseRecapComponent {
  readonly detail = input.required<CaseDetail>();
  protected readonly date = (d: string) => formatDate(d, 'LIST');
  protected diseases(): string {
    return this.detail()
      .diseases.map((d) => d.name)
      .join(', ');
  }
}

@Component({
  selector: 'app-case-recap-dialog',
  imports: [MatDialogModule, MatButtonModule, CaseRecapComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>Case submitted · {{ data.patient.name }}</h2>
    <mat-dialog-content><app-case-recap [detail]="data" /></mat-dialog-content>
    <mat-dialog-actions align="end"
      ><button mat-flat-button type="button" mat-dialog-close cdkFocusInitial>
        Close
      </button></mat-dialog-actions
    >
  `,
})
export class CaseRecapDialogComponent {
  protected readonly data = inject<CaseDetail>(MAT_DIALOG_DATA);
}
