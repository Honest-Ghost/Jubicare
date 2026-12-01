/** CO-03 Family Registration form model + request mapper. */
import { FormControl, FormGroup, Validators } from '@angular/forms';
import {
  LIMITS,
  type BloodGroup,
  type Category,
  type Employment,
  type FamilyCreate,
  type Gender,
  type Income,
} from '@contracts';
import { ageOrDobValue, createAgeOrDobGroup } from '@shared/forms/age-or-dob.component';
import { createUniqueCodeGroup } from '@shared/forms/unique-code-input.component';
import { AppValidators } from '@shared/forms/validators';

const req = Validators.required;
const opt = <T>() => new FormControl<T | null>(null);

/** Optional advance details (shared by CO-03 family head and CO-05 new patient). */
export function createAdvanceGroup() {
  return new FormGroup({
    nationalId: new FormControl<string | null>(null, AppValidators.aadhaar),
    heightCm: new FormControl<number | null>(null, AppValidators.range(LIMITS.HEIGHT_CM, 'Height')),
    weightKg: new FormControl<number | null>(null, AppValidators.range(LIMITS.WEIGHT_KG, 'Weight')),
    bloodGroup: opt<BloodGroup>(),
    category: opt<Category>(),
    isPwd: opt<boolean>(),
    pinCode: new FormControl<string | null>(null, AppValidators.pinCode),
    address: new FormControl<string | null>(null, Validators.maxLength(500)),
  });
}

export function createFamilyForm() {
  return new FormGroup({
    headName: new FormControl('', {
      nonNullable: true,
      validators: [req, Validators.maxLength(LIMITS.NAME_MAX)],
    }),
    gender: new FormControl<Gender | null>(null, req),
    age: createAgeOrDobGroup(),
    employment: new FormControl<Employment | null>(null, req),
    income: new FormControl<Income | null>(null, req),
    contactNo: new FormControl('', { nonNullable: true, validators: [req, AppValidators.mobile] }),
    code: createUniqueCodeGroup({ required: true, memberNo: 1 }),
    totalMembers: new FormControl<number | null>(null, [
      req,
      AppValidators.range(LIMITS.TOTAL_MEMBERS, 'Total family members'),
    ]),
    location: new FormGroup({
      blockId: new FormControl<string | null>(null, req),
      villageId: new FormControl<string | null>(null, req),
    }),
    region: new FormGroup({
      stateId: new FormControl<string | null>(null, req),
      districtId: new FormControl<string | null>(null, req),
    }),
    advance: createAdvanceGroup(),
  });
}
export type FamilyForm = ReturnType<typeof createFamilyForm>;
export type AdvanceGroup = ReturnType<typeof createAdvanceGroup>;

export const blankToNull = <T>(v: T | '' | null | undefined): T | null =>
  v === '' || v === undefined ? null : v;

export function toFamilyRequest(form: FamilyForm): FamilyCreate {
  const v = form.getRawValue();
  const a = v.advance;
  return {
    headName: v.headName.trim(),
    gender: v.gender as Gender,
    ...ageOrDobValue(form.controls.age),
    employment: v.employment as Employment,
    income: v.income as Income,
    contactNo: v.contactNo,
    codePart1: v.code.codePart1.toUpperCase(),
    codePart2: v.code.codePart2.toUpperCase(),
    memberNo: 1,
    totalMembers: Number(v.totalMembers),
    blockId: v.location.blockId as string,
    villageId: v.location.villageId as string,
    stateId: v.region.stateId as string,
    districtId: v.region.districtId as string,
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
