/**
 * PH-05 requisition lines (old-app parity): Medicine (pick from the list, or type a name with the
 * pencil toggle), Dosage form, Qty and Dosage (mg). Same medicine + form + strength once only.
 */
import { FormArray, FormControl, FormGroup, Validators, type ValidatorFn } from '@angular/forms';
import { LIMITS, type DosageForm, type RequisitionLine } from '@contracts';
import { AppValidators } from '@shared/forms/validators';

export type RequisitionLineGroup = FormGroup<{
  custom: FormControl<boolean>;
  medicineId: FormControl<string | null>;
  medicineName: FormControl<string>;
  dosageForm: FormControl<DosageForm | null>;
  quantity: FormControl<number | null>;
  dosageMg: FormControl<number | null>;
}>;
export type RequisitionArray = FormArray<RequisitionLineGroup>;

/** UI mirror of requisitionLineKey in the contract (kept here so zod stays out of the bundle). */
const lineKey = (l: RequisitionLine): string =>
  `${l.medicineId ? `id:${l.medicineId}` : `name:${(l.medicineName ?? '').trim().toLowerCase()}`}|${l.dosageForm}|${l.dosageMg}`;

const noDuplicateLines: ValidatorFn = (c) => {
  const keys = (c as RequisitionArray).controls
    .map((g) => toLine(g))
    .filter((l): l is RequisitionLine => l !== null)
    .map(lineKey);
  return new Set(keys).size === keys.length
    ? null
    : { duplicate: 'Each medicine can only be requested once' };
};

/** Switches the line between "pick from the list" and "type the name". */
export function setCustom(line: RequisitionLineGroup, custom: boolean): void {
  const { medicineId, medicineName } = line.controls;
  line.controls.custom.setValue(custom);
  if (custom) {
    medicineId.setValue(null);
    medicineId.clearValidators();
    medicineName.setValidators([
      Validators.required,
      Validators.minLength(LIMITS.CUSTOM_MEDICINE_NAME.min),
      Validators.maxLength(LIMITS.CUSTOM_MEDICINE_NAME.max),
    ]);
  } else {
    medicineName.setValue('');
    medicineName.clearValidators();
    medicineId.setValidators(Validators.required);
  }
  medicineId.updateValueAndValidity();
  medicineName.updateValueAndValidity();
}

export function createRequisitionLine(): RequisitionLineGroup {
  return new FormGroup({
    custom: new FormControl(false, { nonNullable: true }),
    medicineId: new FormControl<string | null>(null, Validators.required),
    medicineName: new FormControl('', { nonNullable: true }),
    dosageForm: new FormControl<DosageForm | null>('TAB', Validators.required),
    quantity: new FormControl<number | null>(10, [
      Validators.required,
      AppValidators.range(LIMITS.PRESCRIPTION_QTY, 'Quantity'),
    ]),
    dosageMg: new FormControl<number | null>(null, [
      Validators.required,
      AppValidators.range(LIMITS.DOSAGE_MG, 'Dosage'),
    ]),
  });
}

export function createRequisitionArray(): RequisitionArray {
  const a = new FormArray<RequisitionLineGroup>(
    [createRequisitionLine()],
    [noDuplicateLines, AppValidators.minItems(1, 'Add at least one medicine')],
  );
  return a;
}

function toLine(g: RequisitionLineGroup): RequisitionLine | null {
  const v = g.getRawValue();
  const name = v.medicineName.trim();
  if ((!v.custom && !v.medicineId) || (v.custom && !name) || !v.dosageForm) return null;
  return {
    ...(v.custom ? { medicineName: name } : { medicineId: v.medicineId }),
    dosageForm: v.dosageForm,
    dosageMg: Number(v.dosageMg),
    quantity: Number(v.quantity),
  };
}

export function requisitionValue(a: RequisitionArray): RequisitionLine[] {
  return a.controls.map(toLine).filter((l): l is RequisitionLine => l !== null);
}
