/** Typed staff form (AD-06 / AD-09 / AD-12) and its mapping to the API bodies. */
import { FormControl, FormGroup, Validators } from '@angular/forms';
import {
  LIMITS,
  type Applicable,
  type StaffCreate,
  type StaffDetail,
  type StaffStatus,
  type StaffUpdate,
} from '@contracts';
import { AppValidators } from '@shared/forms/validators';
import type { StaffRoleConfig } from './staff-config';

const text = (v = '', validators = [Validators.maxLength(500)]) =>
  new FormControl(v, { nonNullable: true, validators });
const id = (required = false) =>
  new FormControl<string | null>(null, required ? Validators.required : []);

export function createStaffForm(cfg: StaffRoleConfig, isCreate: boolean) {
  return new FormGroup({
    fullName: text('', [Validators.required, Validators.maxLength(LIMITS.NAME_MAX)]),
    registrationNo: text(
      '',
      cfg.fields.registration ? [Validators.required, Validators.maxLength(100)] : [],
    ),
    contactNo: text('', [Validators.required, AppValidators.mobile]),
    applicable: new FormControl<Applicable>('BOTH', { nonNullable: true }),
    location: new FormGroup({
      stateId: id(true),
      districtId: id(true),
      blockId: id(),
      villageId: id(),
    }),
    degree: text('', [Validators.maxLength(100)]),
    address: text(),
    description: text('', [Validators.maxLength(LIMITS.TEXT_MAX)]),
    isActive: new FormControl(true, { nonNullable: true }),
    profileImage: new FormControl<string[]>([], { nonNullable: true }),
    signature: new FormControl<string[]>([], { nonNullable: true }),
    blockAccessIds: new FormControl<string[]>([], {
      nonNullable: true,
      validators: cfg.fields.accessLists
        ? [AppValidators.minItems(1, 'Select at least one block')]
        : [],
    }),
    villageAccessIds: new FormControl<string[]>([], {
      nonNullable: true,
      validators: cfg.fields.accessLists
        ? [AppValidators.minItems(1, 'Select at least one village')]
        : [],
    }),
    username: text('', isCreate ? [Validators.required, AppValidators.username] : []),
    password: text(
      '',
      isCreate ? [Validators.required, Validators.minLength(LIMITS.PASSWORD_MIN_LENGTH)] : [],
    ),
  });
}
export type StaffForm = ReturnType<typeof createStaffForm>;

const orNull = (v: string) => (v.trim() ? v.trim() : null);

export function staffUpdateBody(form: StaffForm, cfg: StaffRoleConfig): StaffUpdate {
  const v = form.getRawValue();
  const status: StaffStatus = v.isActive ? 'ACTIVE' : 'INACTIVE';
  return {
    fullName: v.fullName.trim(),
    contactNo: v.contactNo.trim(),
    registrationNo: cfg.fields.registration ? orNull(v.registrationNo) : null,
    applicable: v.applicable,
    stateId: v.location.stateId ?? undefined,
    districtId: v.location.districtId ?? undefined,
    blockId: v.location.blockId,
    villageId: v.location.villageId,
    degree: cfg.fields.degree ? orNull(v.degree) : null,
    address: orNull(v.address),
    description: orNull(v.description),
    status,
    profileImageId: cfg.fields.profileImage ? (v.profileImage[0] ?? null) : null,
    signatureImageId: cfg.fields.signature ? (v.signature[0] ?? null) : null,
    ...(cfg.fields.accessLists
      ? { blockAccessIds: v.blockAccessIds, villageAccessIds: v.villageAccessIds }
      : {}),
  };
}

export function staffCreateBody(form: StaffForm, cfg: StaffRoleConfig): StaffCreate {
  const v = form.getRawValue();
  const update = staffUpdateBody(form, cfg);
  return {
    ...update,
    fullName: update.fullName ?? '',
    contactNo: update.contactNo ?? '',
    stateId: v.location.stateId ?? '',
    districtId: v.location.districtId ?? '',
    username: v.username.trim(),
    password: v.password,
  } as StaffCreate;
}

export function patchStaffForm(form: StaffForm, d: StaffDetail): void {
  form.patchValue({
    fullName: d.fullName,
    registrationNo: d.registrationNo ?? '',
    contactNo: d.contactNo,
    applicable: d.applicable,
    location: {
      stateId: d.stateId,
      districtId: d.districtId,
      blockId: d.blockId,
      villageId: d.villageId,
    },
    degree: d.degree ?? '',
    address: d.address ?? '',
    description: d.description ?? '',
    isActive: d.status === 'ACTIVE',
    profileImage: d.profileImageId ? [d.profileImageId] : [],
    signature: d.signatureImageId ? [d.signatureImageId] : [],
    blockAccessIds: d.blockAccessIds,
    villageAccessIds: d.villageAccessIds,
  });
}
