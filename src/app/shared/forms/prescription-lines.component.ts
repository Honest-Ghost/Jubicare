/** Prescription lines (DR-04, PH-05): + add line, medicine search, quantity ≥ 1, remove; no duplicates. */
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import {
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
  type ValidatorFn,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { LucideDynamicIcon, LucidePlus, LucideTrash2 } from '@lucide/angular';
import { LIMITS } from '@contracts';
import { MasterOptionsApi } from '@core/api/master-options.api';
import { FormErrorPipe } from './form-error.pipe';
import { SearchableSelectComponent } from './searchable-select.component';
import { AppValidators } from './validators';

export type PrescriptionLineGroup = FormGroup<{
  medicineId: FormControl<string | null>;
  quantity: FormControl<number | null>;
}>;
export type PrescriptionArray = FormArray<PrescriptionLineGroup>;

/** RULE (UI mirror of CaseSubmitSchema): each medicine once per prescription. */
const noDuplicateMedicines: ValidatorFn = (c) => {
  const ids = (c.value as { medicineId: string | null }[]).map((l) => l.medicineId).filter(Boolean);
  return new Set(ids).size === ids.length
    ? null
    : { duplicate: 'Each medicine can only be added once' };
};

export function createPrescriptionLine(): PrescriptionLineGroup {
  return new FormGroup({
    medicineId: new FormControl<string | null>(null, Validators.required),
    quantity: new FormControl<number | null>(1, [
      Validators.required,
      AppValidators.range(LIMITS.PRESCRIPTION_QTY, 'Quantity'),
    ]),
  });
}

export function createPrescriptionArray(): PrescriptionArray {
  return new FormArray<PrescriptionLineGroup>([], noDuplicateMedicines);
}

export function prescriptionValue(
  a: PrescriptionArray,
): { medicineId: string; quantity: number }[] {
  return a
    .getRawValue()
    .flatMap((l) =>
      l.medicineId && l.quantity
        ? [{ medicineId: l.medicineId, quantity: Number(l.quantity) }]
        : [],
    );
}

@Component({
  selector: 'app-prescription-lines',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    LucideDynamicIcon,
    SearchableSelectComponent,
    FormErrorPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid gap-3">
      @for (line of lines().controls; track line; let i = $index) {
        <div
          class="grid grid-cols-[minmax(0,1fr)_88px_auto] items-start gap-2 rounded-xl border border-line bg-white p-2"
          [formGroup]="line"
        >
          <app-searchable-select
            [control]="line.controls.medicineId"
            [label]="'Medicine ' + (i + 1)"
            [search]="searchMedicines"
            [required]="true"
          />
          <mat-form-field appearance="outline"
            ><mat-label>Qty</mat-label
            ><input matInput type="number" inputmode="numeric" min="1" formControlName="quantity" />
            <mat-error>{{
              line.controls.quantity.errors | formError: 'Quantity'
            }}</mat-error></mat-form-field
          >
          <!-- mt-7 = label row (24px) + centring a 32px button on the 40px field -->
          <button
            type="button"
            class="icon-btn icon-btn--danger mt-7"
            [attr.aria-label]="'Remove medicine ' + (i + 1)"
            (click)="lines().removeAt(i)"
          >
            <svg [lucideIcon]="trashIcon" [size]="16" [strokeWidth]="2"></svg>
          </button>
        </div>
      }
      @if (lines().errors?.['duplicate']; as msg) {
        <p class="text-xs text-danger" role="alert">{{ msg }}</p>
      }
      <button
        mat-stroked-button
        type="button"
        class="justify-self-start"
        (click)="lines().push(newLine())"
      >
        <svg [lucideIcon]="plusIcon" [size]="16" class="mr-1 inline"></svg>{{ addLabel() }}
      </button>
    </div>
  `,
})
export class PrescriptionLinesComponent {
  private readonly options = inject(MasterOptionsApi);
  protected readonly plusIcon = LucidePlus;
  protected readonly trashIcon = LucideTrash2;
  protected readonly newLine = createPrescriptionLine;
  readonly lines = input.required<PrescriptionArray>();
  readonly addLabel = input('Add medicine');
  protected readonly searchMedicines = (q: string) => this.options.options('medicines', { q });
}
