/** CO-07 Attendance form model + mapper. One log per counsellor per day (editable today). */
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { LIMITS, type AttendanceLog, type AttendanceUpsert } from '@contracts';
import { AppValidators } from '@shared/forms/validators';

const req = Validators.required;

const ATTENDANCE_RULES = [
  AppValidators.anyTrue(
    ['doctorPresent', 'pharmacistPresent', 'driverPresent'],
    'Mark at least one person present',
  ),
  AppValidators.notLessThan(
    'mmuStartKm',
    'mmuEndKm',
    'Ending km must be greater than or equal to starting km',
  ),
];

export function createAttendanceForm() {
  return new FormGroup(
    {
      doctorPresent: new FormControl(false, { nonNullable: true }),
      pharmacistPresent: new FormControl(false, { nonNullable: true }),
      driverPresent: new FormControl(false, { nonNullable: true }),
      location: new FormGroup({
        districtId: new FormControl<string | null>(null, req),
        villageId: new FormControl<string | null>(null, req),
      }),
      totalCollection: new FormControl<number | null>(null, [
        req,
        AppValidators.range(LIMITS.COLLECTION, 'Total collection'),
      ]),
      mmuStartKm: new FormControl<number | null>(null, [
        req,
        AppValidators.range(LIMITS.KM, 'MMU starting km'),
      ]),
      mmuEndKm: new FormControl<number | null>(null, [
        req,
        AppValidators.range(LIMITS.KM, 'MMU ending km'),
      ]),
      photoIds: new FormControl<string[]>([], {
        nonNullable: true,
        validators: AppValidators.minItems(1, 'Take at least one photo'),
      }),
    },
    { validators: ATTENDANCE_RULES },
  );
}
export type AttendanceForm = ReturnType<typeof createAttendanceForm>;

/** RULE (CO-07): Total Run = ending km − starting km (shown read-only; recomputed by the server). */
export function totalRun(start: number | null, end: number | null): number | null {
  return start === null || end === null || end < start ? null : Math.round((end - start) * 10) / 10;
}

export function patchFromLog(form: AttendanceForm, log: AttendanceLog): void {
  form.patchValue({
    doctorPresent: log.doctorPresent,
    pharmacistPresent: log.pharmacistPresent,
    driverPresent: log.driverPresent,
    totalCollection: log.totalCollection,
    mmuStartKm: log.mmuStartKm,
    mmuEndKm: log.mmuEndKm,
    photoIds: log.photos.map((p) => p.id),
  });
  form.controls.location.patchValue({ districtId: log.districtId });
  form.controls.location.patchValue({ villageId: log.villageId });
}

export function toAttendanceRequest(form: AttendanceForm): AttendanceUpsert {
  const v = form.getRawValue();
  return {
    doctorPresent: v.doctorPresent,
    pharmacistPresent: v.pharmacistPresent,
    driverPresent: v.driverPresent,
    districtId: v.location.districtId as string,
    villageId: v.location.villageId as string,
    totalCollection: Number(v.totalCollection),
    mmuStartKm: Number(v.mmuStartKm),
    mmuEndKm: Number(v.mmuEndKm),
    photoIds: v.photoIds,
  };
}
