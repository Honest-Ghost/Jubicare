/** CO-05 Fill Appointment form model, prefill from an existing patient, and request mapper. */
import { FormControl, FormGroup, Validators } from '@angular/forms';
import {
  LIMITS,
  type AppointmentCreate,
  type FeeType,
  type Gender,
  type PatientCandidate,
  type NewPatientInput,
  type PatientDetail,
  type Trimester,
} from '@contracts';
import { isoDate } from '@core/util/date';
import { ageOrDobValue, createAgeOrDobGroup } from '@shared/forms/age-or-dob.component';
import { createUniqueCodeGroup, uniqueCodeOf } from '@shared/forms/unique-code-input.component';
import { AppValidators } from '@shared/forms/validators';
import { createVitalsGroup, vitalsValue } from '@shared/forms/vitals-fields.component';
import { blankToNull, createAdvanceGroup } from '../families/family.form';

const req = Validators.required;

export function createAppointmentForm() {
  return new FormGroup({
    identity: new FormGroup({
      name: new FormControl('', {
        nonNullable: true,
        validators: [req, Validators.maxLength(LIMITS.NAME_MAX)],
      }),
      gender: new FormControl<Gender | null>(null, req),
      age: createAgeOrDobGroup(),
      contactNo: new FormControl('', { nonNullable: true, validators: [AppValidators.mobile] }),
      code: createUniqueCodeGroup({ required: false }),
    }),
    location: new FormGroup({
      blockId: new FormControl<string | null>(null, req),
      villageId: new FormControl<string | null>(null, req),
    }),
    /** Old-app "Is Patient Pregnant?" (female only) -> maternal-health record. */
    pregnancy: new FormGroup({
      isPregnant: new FormControl(false, { nonNullable: true }),
      trimester: new FormControl<Trimester | null>(null),
    }),
    advance: createAdvanceGroup(),
    symptomIds: new FormControl<string[]>([], { nonNullable: true }),
    vitals: createVitalsGroup(),
    sendPrescription: new FormControl(false, { nonNullable: true }),
    appointmentDate: new FormControl<Date | null>(new Date(), req),
    takingMedication: new FormControl<boolean | null>(null),
    feeType: new FormControl<FeeType | null>(null, req),
    paidAmount: new FormControl<number | null>(
      null,
      AppValidators.range(LIMITS.FEES_AMOUNT, 'Paid amount'),
    ),
    doctorId: new FormControl<string | null>(null, req),
    previousPrescription: new FormControl<string[]>([], { nonNullable: true }),
    patientRemarks: new FormControl<string | null>(null, Validators.maxLength(LIMITS.TEXT_MAX)),
  });
}
export type AppointmentForm = ReturnType<typeof createAppointmentForm>;

/** RULE (01 CO-05): contact number or a complete unique code is required for a new patient. */
export function hasContactOrCode(form: AppointmentForm): boolean {
  const id = form.controls.identity;
  return Boolean(id.controls.contactNo.value) || uniqueCodeOf(id.controls.code) !== null;
}

/** Fills and locks identity fields from a matched patient (01 CO-05). */
export function prefillPatient(form: AppointmentForm, p: PatientDetail | PatientCandidate): void {
  const { identity, location } = form.controls;
  const [part1 = '', part2 = '', member] = (p.uniqueCode ?? '').split('-');
  identity.patchValue({
    name: p.name,
    gender: p.gender,
    contactNo: p.contactNo ?? '',
    code: { codePart1: part1, codePart2: part2, memberNo: member ? Number(member) : null },
  });
  identity.controls.age.patchValue(
    p.dob
      ? { mode: 'DOB', dob: new Date(`${p.dob}T12:00:00`) }
      : { mode: 'AGE', ageYears: p.ageYears, ageMonths: p.ageMonths ?? 0 },
  );
  location.patchValue({ blockId: p.blockId });
  location.patchValue({ villageId: p.villageId });
  identity.disable();
  location.disable();
  form.controls.advance.disable();
}

export function unlockIdentity(form: AppointmentForm): void {
  form.controls.identity.enable();
  form.controls.location.enable();
  form.controls.advance.enable();
  form.controls.identity.controls.age.controls.mode.updateValueAndValidity();
}

/** New-patient part of the booking request (identity, location and optional advance details). */
function newPatientValue(form: AppointmentForm): NewPatientInput {
  const v = form.getRawValue();
  const id = v.identity;
  const code = form.controls.identity.controls.code;
  const a = v.advance;
  return {
    name: id.name.trim(),
    gender: id.gender as Gender,
    ...ageOrDobValue(form.controls.identity.controls.age),
    contactNo: id.contactNo || null,
    ...(uniqueCodeOf(code)
      ? {
          codePart1: id.code.codePart1.toUpperCase(),
          codePart2: id.code.codePart2.toUpperCase(),
          memberNo: id.code.memberNo,
        }
      : {}),
    blockId: v.location.blockId as string,
    villageId: v.location.villageId as string,
    nationalId: blankToNull(a.nationalId),
    heightCm: blankToNull(a.heightCm),
    weightKg: blankToNull(a.weightKg),
    bloodGroup: a.bloodGroup,
    category: a.category,
    isPwd: a.isPwd,
    pinCode: blankToNull(a.pinCode),
    address: blankToNull(a.address?.trim()),
  };
}

export function toAppointmentRequest(
  form: AppointmentForm,
  existingPatientId: string | null,
): AppointmentCreate {
  const v = form.getRawValue();
  const pregnant = v.pregnancy.isPregnant && v.pregnancy.trimester;
  return {
    patient: existingPatientId ? { existingPatientId } : newPatientValue(form),
    symptomIds: v.symptomIds,
    vitals: vitalsValue(form.controls.vitals),
    sendPrescription: v.sendPrescription,
    appointmentDate: isoDate(v.appointmentDate ?? new Date()),
    takingMedication: v.takingMedication,
    feeType: v.feeType as FeeType,
    paidAmount: v.feeType === 'PAID' ? v.paidAmount : null,
    doctorId: v.doctorId,
    previousPrescriptionId: v.previousPrescription[0] ?? null,
    patientRemarks: v.patientRemarks?.trim() || null,
    pregnancy: pregnant ? { trimester: v.pregnancy.trimester as Trimester } : null,
  };
}

/** Trimester is required only while "Is Patient Pregnant?" is ticked. */
export function syncPregnancyValidators(form: AppointmentForm): void {
  const { isPregnant, trimester } = form.controls.pregnancy.controls;
  trimester.setValidators(isPregnant.value ? Validators.required : null);
  if (!isPregnant.value) trimester.setValue(null, { emitEvent: false });
  trimester.updateValueAndValidity({ emitEvent: false });
}
