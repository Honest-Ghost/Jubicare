/** Staff contracts (04 §3) for doctors, counsellors and pharmacists. */
import { z } from 'zod';
import {
  APPLICABLE_VALUES,
  FIELD_ROLES,
  STAFF_ROLE_SLUGS,
  STAFF_STATUSES,
  type StaffRole,
} from '../enums';
import { LIMITS, PATTERNS } from '../constants';
import {
  IdSchema,
  IsoDateSchema,
  IsoDateTimeSchema,
  ListQueryShape,
  MobileSchema,
  QueryBooleanSchema,
} from './common';

export const StaffRoleSlugSchema = z.enum(STAFF_ROLE_SLUGS);
export const StaffRoleParamsSchema = z.object({ role: StaffRoleSlugSchema });
export const StaffRoleIdParamsSchema = z.object({ role: StaffRoleSlugSchema, id: IdSchema });

export const StaffListQuerySchema = z.object({
  ...ListQueryShape,
  stateId: IdSchema.optional(),
  districtId: IdSchema.optional(),
  status: z.enum(STAFF_STATUSES).optional(),
});
export type StaffListQuery = z.infer<typeof StaffListQuerySchema>;

export const StaffRowSchema = z.object({
  id: IdSchema,
  role: z.enum(FIELD_ROLES),
  fullName: z.string(),
  registrationNo: z.string().nullable(),
  contactNo: z.string(),
  address: z.string().nullable(),
  stateId: IdSchema,
  stateName: z.string(),
  districtId: IdSchema,
  districtName: z.string(),
  status: z.enum(STAFF_STATUSES),
  /** Doctors only: number of distinct patients with appointments assigned to them. */
  patientCount: z.number().int().optional(),
});
export type StaffRow = z.infer<typeof StaffRowSchema>;

export const StaffDetailSchema = StaffRowSchema.extend({
  userId: IdSchema,
  username: z.string(),
  partnerName: z.string(),
  applicable: z.enum(APPLICABLE_VALUES),
  blockId: IdSchema.nullable(),
  blockName: z.string().nullable(),
  villageId: IdSchema.nullable(),
  villageName: z.string().nullable(),
  degree: z.string().nullable(),
  description: z.string().nullable(),
  profileImageId: IdSchema.nullable(),
  profileImageUrl: z.string().nullable(),
  signatureImageId: IdSchema.nullable(),
  signatureImageUrl: z.string().nullable(),
  blockAccessIds: z.array(IdSchema),
  villageAccessIds: z.array(IdSchema),
  lastSyncedAt: IsoDateTimeSchema.nullable(),
});
export type StaffDetail = z.infer<typeof StaffDetailSchema>;

const OptionalText = (max: number) => z.string().trim().max(max).nullable().optional();

/** Editable profile fields shared by create and update. */
export const StaffProfileShape = {
  partnerId: IdSchema.optional(), // ignored: partner comes from the token (03 §0)
  fullName: z.string().trim().min(1, { error: 'Full name is required' }).max(LIMITS.NAME_MAX),
  contactNo: MobileSchema,
  registrationNo: OptionalText(100),
  applicable: z.enum(APPLICABLE_VALUES).default('BOTH'),
  stateId: IdSchema,
  districtId: IdSchema,
  blockId: IdSchema.nullable().optional(),
  villageId: IdSchema.nullable().optional(),
  degree: OptionalText(100),
  address: OptionalText(500),
  description: OptionalText(LIMITS.TEXT_MAX),
  status: z.enum(STAFF_STATUSES).default('ACTIVE'),
  profileImageId: IdSchema.nullable().optional(),
  signatureImageId: IdSchema.nullable().optional(),
  blockAccessIds: z.array(IdSchema).optional(),
  villageAccessIds: z.array(IdSchema).optional(),
};

const CredentialsShape = {
  username: z
    .string()
    .trim()
    .regex(PATTERNS.USERNAME, { error: 'Username: 3–100 letters, digits, . _ -' }),
  password: z
    .string()
    .min(LIMITS.PASSWORD_MIN_LENGTH, {
      error: `Password must be at least ${LIMITS.PASSWORD_MIN_LENGTH} characters`,
    }),
};

export const StaffCreateSchema = z.strictObject({ ...StaffProfileShape, ...CredentialsShape });
export type StaffCreate = z.infer<typeof StaffCreateSchema>;
export const StaffUpdateSchema = z.strictObject(StaffProfileShape).partial();
export type StaffUpdate = z.infer<typeof StaffUpdateSchema>;

/**
 * Role-specific required fields (AD-06/09/12): doctors need a registration number;
 * pharmacists need at least one block and one village in their access lists.
 * Returns field-level issues; empty array = valid.
 */
export function staffRoleIssues(
  role: StaffRole,
  body: Partial<StaffCreate>,
): { field: string; message: string }[] {
  const issues: { field: string; message: string }[] = [];
  if (role === 'DOCTOR' && !body.registrationNo) {
    issues.push({ field: 'registrationNo', message: 'Registration No. is required' });
  }
  if (role === 'PHARMACIST' && !body.blockAccessIds?.length) {
    issues.push({ field: 'blockAccessIds', message: 'Select at least one block' });
  }
  if (role === 'PHARMACIST' && !body.villageAccessIds?.length) {
    issues.push({ field: 'villageAccessIds', message: 'Select at least one village' });
  }
  return issues;
}

export const ResetPasswordSchema = z.strictObject({ newPassword: CredentialsShape.password });
export type ResetPassword = z.infer<typeof ResetPasswordSchema>;

export const StaffSummarySchema = z.object({
  profile: StaffDetailSchema,
  totalAppointments: z.number().int(),
  pendingCases: z.number().int(),
  todayCases: z.number().int(),
  lastSyncedAt: IsoDateTimeSchema.nullable(),
});
export type StaffSummary = z.infer<typeof StaffSummarySchema>;

export const StaffPatientsQuerySchema = z.object({
  ...ListQueryShape,
  stateId: IdSchema.optional(),
  districtId: IdSchema.optional(),
  pending: QueryBooleanSchema.optional(),
});
export type StaffPatientsQuery = z.input<typeof StaffPatientsQuerySchema>;

/** Row for AD-07 / AD-10 / AD-13 tables; each screen shows the columns it needs. */
export const StaffPatientRowSchema = z.object({
  patientId: IdSchema,
  appointmentId: IdSchema.nullable(),
  name: z.string(),
  uniqueCode: z.string().nullable(),
  contactNo: z.string().nullable(),
  location: z.string(),
  stateName: z.string(),
  districtName: z.string(),
  registrationDate: IsoDateSchema,
  symptoms: z.array(z.string()),
  diseases: z.array(z.string()),
  bp: z.string().nullable(),
});
export type StaffPatientRow = z.infer<typeof StaffPatientRowSchema>;

export const DoctorOptionSchema = z.object({
  id: IdSchema,
  name: z.string(),
  registrationNo: z.string().nullable(),
});
export type DoctorOption = z.infer<typeof DoctorOptionSchema>;
