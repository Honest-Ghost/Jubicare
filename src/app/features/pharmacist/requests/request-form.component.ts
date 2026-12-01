/**
 * PH-05 Requisition (old-app parity): one card per medicine — Medicine (list, or type it with the
 * pencil), Dosage form, Qty, Dosage (mg), remove (×) — then Add More and Submit Requisition.
 */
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
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  LucideDynamicIcon,
  LucideList,
  LucidePencil,
  LucidePlus,
  LucideSend,
  LucideX,
} from '@lucide/angular';
import { finalize } from 'rxjs';
import { DOSAGE_FORM_LABELS, toOptions, type MedicineRequestDetail } from '@contracts';
import { MasterOptionsApi } from '@core/api/master-options.api';
import { MedicineRequestsApi } from '@core/api/care.api';
import { toApiError } from '@core/api/api-error';
import { FormErrorPipe } from '@shared/forms/form-error.pipe';
import { SearchableSelectComponent } from '@shared/forms/searchable-select.component';
import { applyServerErrors, revealErrors } from '@shared/forms/server-errors';
import { ToastService } from '@shared/ui/toast.service';
import {
  createRequisitionArray,
  createRequisitionLine,
  requisitionValue,
  setCustom,
  type RequisitionLineGroup,
} from './requisition-lines';

@Component({
  selector: 'app-request-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    LucideDynamicIcon,
    SearchableSelectComponent,
    FormErrorPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form [formGroup]="form()" (ngSubmit)="submit()" class="card grid gap-3 p-3 sm:p-4" novalidate>
      <div class="grid gap-3 lg:grid-cols-2">
        @for (line of lines().controls; track line; let i = $index) {
          <fieldset
            class="grid gap-x-3 rounded-xl border border-line bg-white p-3"
            [formGroup]="line"
          >
            <legend class="sr-only">Medicine {{ i + 1 }}</legend>
            <div class="grid grid-cols-[minmax(0,1fr)_auto_auto] items-start gap-1">
              @if (line.controls.custom.value) {
                <mat-form-field appearance="outline">
                  <mat-label>Medicine name</mat-label>
                  <input
                    matInput
                    formControlName="medicineName"
                    required
                    autocomplete="off"
                    maxlength="100"
                  />
                  <mat-hint>Not in the list? Type it here.</mat-hint>
                  <mat-error>{{
                    line.controls.medicineName.errors | formError: 'Medicine name'
                  }}</mat-error>
                </mat-form-field>
              } @else {
                <app-searchable-select
                  [control]="line.controls.medicineId"
                  label="Medicine"
                  [search]="searchMedicines"
                  [required]="true"
                />
              }
              <button
                type="button"
                class="icon-btn mt-7"
                [attr.aria-label]="
                  line.controls.custom.value
                    ? 'Pick medicine ' + (i + 1) + ' from the list'
                    : 'Type medicine ' + (i + 1) + ' name'
                "
                [attr.aria-pressed]="line.controls.custom.value"
                (click)="toggleCustom(line)"
              >
                <svg
                  [lucideIcon]="line.controls.custom.value ? listIcon : pencilIcon"
                  [size]="18"
                ></svg>
              </button>
              <button
                type="button"
                class="icon-btn icon-btn--danger mt-7"
                [attr.aria-label]="'Remove medicine ' + (i + 1)"
                [disabled]="lines().length === 1"
                (click)="lines().removeAt(i)"
              >
                <svg [lucideIcon]="removeIcon" [size]="18"></svg>
              </button>
            </div>
            <div class="grid grid-cols-2 gap-x-3">
              <mat-form-field appearance="outline">
                <mat-label>Dosage form</mat-label>
                <mat-select formControlName="dosageForm" required>
                  @for (o of dosageForms; track o.value) {
                    <mat-option [value]="o.value">{{ o.label }}</mat-option>
                  }
                </mat-select>
                <mat-error>{{
                  line.controls.dosageForm.errors | formError: 'Dosage form'
                }}</mat-error>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Qty</mat-label>
                <input
                  matInput
                  type="number"
                  inputmode="numeric"
                  min="1"
                  formControlName="quantity"
                  required
                />
                <mat-error>{{ line.controls.quantity.errors | formError: 'Quantity' }}</mat-error>
              </mat-form-field>
            </div>
            <mat-form-field appearance="outline">
              <mat-label>Dosage (mg)</mat-label>
              <input
                matInput
                type="number"
                inputmode="decimal"
                min="0"
                step="any"
                placeholder="e.g. 500"
                formControlName="dosageMg"
                required
              />
              <mat-error>{{ line.controls.dosageMg.errors | formError: 'Dosage' }}</mat-error>
            </mat-form-field>
          </fieldset>
        }
      </div>
      @if (lines().errors?.['duplicate']; as msg) {
        <p class="text-xs text-danger" role="alert">{{ msg }}</p>
      }
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button mat-stroked-button type="button" class="touch-target" (click)="addLine()">
          <svg [lucideIcon]="plusIcon" [size]="16" class="mr-1 inline"></svg>Add More
        </button>
        <button
          mat-flat-button
          type="submit"
          class="touch-target sm:min-w-56"
          [disabled]="isSaving()"
        >
          <svg [lucideIcon]="sendIcon" [size]="16" class="mr-1 inline"></svg>
          {{ isSaving() ? 'Submitting…' : 'Submit Requisition' }}
        </button>
      </div>
    </form>
  `,
})
export class RequestFormComponent {
  private readonly api = inject(MedicineRequestsApi);
  private readonly options = inject(MasterOptionsApi);
  private readonly toast = inject(ToastService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly created = output<MedicineRequestDetail>();
  protected readonly form = signal(new FormGroup({ items: createRequisitionArray() }));
  protected readonly lines = () => this.form().controls.items;
  protected readonly isSaving = signal(false);
  protected readonly dosageForms = toOptions(DOSAGE_FORM_LABELS);
  protected readonly plusIcon = LucidePlus;
  protected readonly sendIcon = LucideSend;
  protected readonly pencilIcon = LucidePencil;
  protected readonly listIcon = LucideList;
  protected readonly removeIcon = LucideX;
  protected readonly searchMedicines = (q: string) => this.options.options('medicines', { q });

  protected addLine(): void {
    this.lines().push(createRequisitionLine());
  }

  protected toggleCustom(line: RequisitionLineGroup): void {
    setCustom(line, !line.controls.custom.value);
  }

  protected submit(): void {
    const form = this.form();
    const lines = form.controls.items;
    if (form.invalid) return revealErrors(form, this.host.nativeElement);
    this.isSaving.set(true);
    this.api
      .create({ items: requisitionValue(lines) })
      .pipe(finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: (r) => {
          this.toast.success(`Requisition ${r.code} submitted`);
          this.form.set(new FormGroup({ items: createRequisitionArray() }));
          this.created.emit(r);
        },
        error: (e: unknown) => {
          const err = toApiError(e);
          if (!applyServerErrors(form, err)) this.toast.error(err.message);
        },
      });
  }
}
