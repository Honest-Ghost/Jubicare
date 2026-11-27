/** DR-04 form model: vitals, diseases (≥1), prescription lines or explicit "No medicine" (A-17), remarks. */
import { FormControl, FormGroup, Validators, type ValidatorFn } from '@angular/forms';
import { LIMITS, type CaseDetail, type CaseSubmit } from '@contracts';
import {
  createPrescriptionArray,
  prescriptionValue,
  type PrescriptionArray,
} from '@shared/forms/prescription-lines.component';
import { AppValidators } from '@shared/forms/validators';
import {
  createVitalsGroup,
  vitalsValue,
  type VitalsGroup,
} from '@shared/forms/vitals-fields.component';

export type CaseForm = FormGroup<{
  vitals: VitalsGroup;
  diseaseIds: FormControl<string[]>;
  prescription: PrescriptionArray;
  noMedicineConfirmed: FormControl<boolean>;
  doctorRemarks: FormControl<string>;
}>;

/** RULE (UI mirror of CaseSubmitSchema): at least one line unless "No medicine" is ticked. */
const prescriptionRequired: ValidatorFn = (g) => {
  const lines = (g.get('prescription')?.value as unknown[] | undefined)?.length ?? 0;
  return lines > 0 || g.get('noMedicineConfirmed')?.value === true
    ? null
    : { prescriptionRequired: 'Add at least one medicine or tick "No medicine required"' };
};

export function createCaseForm(c: CaseDetail): CaseForm {
  return new FormGroup(
    {
      vitals: createVitalsGroup(c.vitals),
      diseaseIds: new FormControl<string[]>([], {
        nonNullable: true,
        validators: AppValidators.minItems(1, 'Select at least one disease'),
      }),
      prescription: createPrescriptionArray(),
      noMedicineConfirmed: new FormControl(false, { nonNullable: true }),
      doctorRemarks: new FormControl('', {
        nonNullable: true,
        validators: Validators.maxLength(LIMITS.REMARKS_MAX),
      }),
    },
    { validators: prescriptionRequired },
  );
}

export function caseSubmitValue(f: CaseForm): CaseSubmit {
  const v = f.getRawValue();
  const prescription = prescriptionValue(f.controls.prescription);
  return {
    vitals: vitalsValue(f.controls.vitals),
    diseaseIds: v.diseaseIds,
    prescription,
    doctorRemarks: v.doctorRemarks.trim() || null,
    noMedicineConfirmed: prescription.length === 0 ? v.noMedicineConfirmed : undefined,
  };
}
