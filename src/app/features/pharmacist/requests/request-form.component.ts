/** PH-05 new request: multi-line Medicine + Quantity (reuses PrescriptionLines) → REQUESTED. */
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  output,
  signal,
} from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { finalize } from 'rxjs';
import type { MedicineRequestDetail } from '@contracts';
import { MedicineRequestsApi } from '@core/api/care.api';
import { toApiError } from '@core/api/api-error';
import {
  createPrescriptionArray,
  createPrescriptionLine,
  prescriptionValue,
  PrescriptionLinesComponent,
} from '@shared/forms/prescription-lines.component';
import { applyServerErrors, revealErrors } from '@shared/forms/server-errors';
import { AppValidators } from '@shared/forms/validators';
import { SectionPanelComponent } from '@shared/ui/display.components';
import { ToastService } from '@shared/ui/toast.service';

function createRequestForm() {
  const items = createPrescriptionArray();
  items.addValidators(AppValidators.minItems(1, 'Add at least one medicine'));
  items.push(createPrescriptionLine());
  return new FormGroup({ items });
}

@Component({
  selector: 'app-request-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    PrescriptionLinesComponent,
    SectionPanelComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-section-panel title="New Medicine Request" [collapsible]="true" [(open)]="isOpen">
      <form [formGroup]="form()" (ngSubmit)="submit()" class="grid gap-3" novalidate>
        <app-prescription-lines [lines]="form().controls.items" addLabel="Add medicine" />
        @if (form().controls.items.touched && form().controls.items.errors?.['minItems']; as msg) {
          <p class="text-xs text-danger" role="alert">{{ msg }}</p>
        }
        <button mat-flat-button type="submit" class="h-11" [disabled]="isSaving()">
          {{ isSaving() ? 'Sending…' : 'Send Request' }}
        </button>
      </form>
    </app-section-panel>
  `,
})
export class RequestFormComponent {
  private readonly api = inject(MedicineRequestsApi);
  private readonly toast = inject(ToastService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly created = output<MedicineRequestDetail>();
  protected readonly form = signal(createRequestForm());
  protected readonly isSaving = signal(false);
  protected readonly isOpen = signal(false);

  protected submit(): void {
    const form = this.form();
    if (form.invalid) return revealErrors(form, this.host.nativeElement);
    this.isSaving.set(true);
    this.api
      .create({ items: prescriptionValue(form.controls.items) })
      .pipe(finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: (r) => {
          this.toast.success(`Request ${r.code} sent`);
          this.form.set(createRequestForm());
          this.isOpen.set(false);
          this.created.emit(r);
        },
        error: (e: unknown) => {
          const err = toApiError(e);
          if (!applyServerErrors(form, err)) this.toast.error(err.message);
        },
      });
  }
}
