/** Families & patients contracts (04 §4). */
import { z } from 'zod';
import { CASE_STATUSES, CATEGORIES, DELIVERY_STATUSES, GENDERS } from '../enums';
import { BLOOD_GROUPS, EMPLOYMENT_VALUES, INCOME_VALUES } from '../options';
import { LIMITS, PATTERNS } from '../constants';
import {
  AGE_OR_DOB_ISSUE,
  AgeOrDobShape,
  DateRangeShape,
  hasAgeOrDob,
  IdSchema,
  IsoDateSchema,
  IsoDateTimeSchema,
  ListQueryShape,
  LocationFilterShape,
  MobileSchema,
  OptionSchema,
  VitalsSchema,
  decimalInRange,
} from './common';

export const CodePartSchema = z
  .string()
  .trim()
  .regex(PATTERNS.CODE_PART, { error: 'Use 1–20 letters or digits' });

/** Optional "Advance Details" captured at family registration (CO-03). */
export const AdvanceDetailsShape = {
  nationalId: z
    .string()
    .regex(PATTERNS.AADHAAR, { error: 'Aadhaar number must be 12 digits' })
    .nullable()
    .optional(),
  heightCm: decimalInRange(LIMITS.HEIGHT_CM, 'Height').nullable().optional(),
  weightKg: decimalInRange(LIMITS.WEIGHT_KG, 'Weight').nullable().optional(),
  bloodGroup: z.enum(BLOOD_GROUPS).nullable().optional(),
  category: z.enum(CATEGORIES).nullable().optional(),
  isPwd: z.boolean().nullable().optional(),
  pinCode: z
    .string()
    .regex(PATTERNS.PIN_CODE, { error: 'Pin code must be 6 digits' })
    .nullable()
    .optional(),
  address: z.string().trim().max(500).nullable().optional(),
};

export const FamilyCreateSchema = z
  .strictObject({
    headName: z
      .string()
      .trim()
      .min(1, { error: 'Head of household is required' })
      .max(LIMITS.NAME_MAX),
    gender: z.enum(GENDERS),
    ...AgeOrDobShape,
    employment: z.enum(EMPLOYMENT_VALUES),
    income: z.enum(INCOME_VALUES),
    contactNo: MobileSchema,
    codePart1: CodePartSchema,
    codePart2: CodePartSchema,
    memberNo: z.literal(1).default(1),
    totalMembers: z.number().int().min(LIMITS.TOTAL_MEMBERS.min).max(LIMITS.TOTAL_MEMBERS.max),
    stateId: IdSchema,
    districtId: IdSchema,
    blockId: IdSchema,
    villageId: IdSchema,
    ...AdvanceDetailsShape,
  })
  .refine(hasAgeOrDob, AGE_OR_DOB_ISSUE);
export type FamilyCreate = z.input<typeof FamilyCreateSchema>;

export const FamilyRowSchema = z.object({
  id: IdSchema,
  headName: z.string(),
  codeRoot: z.string(),
  uniqueCode: z.string(),
  contactNo: z.string(),
  totalMembers: z.number().int(),
  villageName: z.string(),
  blockName: z.string(),
  createdAt: IsoDateTimeSchema,
});
export type FamilyRow = z.infer<typeof FamilyRowSchema>;
export const FamilyCreatedSchema = z.object({ family: FamilyRowSchema, patientId: IdSchema });
export type FamilyCreated = z.infer<typeof FamilyCreatedSchema>;

export const PatientListQuerySchema = z.object({
  ...ListQueryShape,
  ...LocationFilterShape,
  ...DateRangeShape,
});
export type PatientListQuery = z.infer<typeof PatientListQuerySchema>;

export const MedicineLineSchema = z.object({
  medicineId: IdSchema,
  name: z.string(),
  quantity: z.number().int(),
});
export type MedicineLine = z.infer<typeof MedicineLineSchema>;

/** Row for AD-02, CO-04, DR-03 and AD-16 style lists. */
export const PatientRowSchema = z.object({
  id: IdSchema,
  displayId: z.string(),
  uniqueCode: z.string().nullable(),
  name: z.string(),
  ageYears: z.number().int().nullable(),
  gender: z.enum(GENDERS),
  contactNo: z.string().nullable(),
  villageName: z.string(),
  blockName: z.string(),
  districtName: z.string(),
  stateName: z.string(),
  latestAppointmentDate: IsoDateSchema.nullable(),
  symptoms: z.array(z.string()),
  diseases: z.array(z.string()),
  medicines: z.array(z.string()),
  addedBy: z.string(),
  createdAt: IsoDateTimeSchema,
});
export type PatientRow = z.infer<typeof PatientRowSchema>;

/** AD-24 adds the decrypted national id — the only response that carries it. */
export const PatientReportRowSchema = PatientRowSchema.extend({
  nationalId: z.string().nullable(),
});
export type PatientReportRow = z.infer<typeof PatientReportRowSchema>;
export const PatientReportQuerySchema = z.object({
  ...ListQueryShape,
  stateId: IdSchema.optional(),
  districtId: IdSchema.optional(),
  blockId: IdSchema.optional(),
  ...DateRangeShape,
});

export const PatientLookupQuerySchema = z.object({
  contact: z.string().trim().max(15).optional(),
  code: z.string().trim().max(100).optional(),
  q: z.string().trim().max(100).optional(),
});
export type PatientLookupQuery = z.infer<typeof PatientLookupQuerySchema>;

export const PatientCandidateSchema = z.object({
  id: IdSchema,
  name: z.string(),
  gender: z.enum(GENDERS),
  ageYears: z.number().int().nullable(),
  ageMonths: z.number().int().nullable(),
  dob: IsoDateSchema.nullable(),
  contactNo: z.string().nullable(),
  uniqueCode: z.string().nullable(),
  villageId: IdSchema,
  villageName: z.string(),
  blockId: IdSchema,
});
export type PatientCandidate = z.infer<typeof PatientCandidateSchema>;

export const LatestCaseSchema = z.object({
  appointmentId: IdSchema,
  appointmentDate: IsoDateSchema,
  counsellorName: z.string(),
  doctorName: z.string().nullable(),
  pharmacistName: z.string().nullable(),
  symptoms: z.array(OptionSchema),
  diseases: z.array(OptionSchema),
  medicines: z.array(MedicineLineSchema),
  vitals: VitalsSchema,
  caseStatus: z.enum(CASE_STATUSES),
  deliveryStatus: z.enum(DELIVERY_STATUSES),
  doctorRemarks: z.string().nullable(),
});
export type LatestCase = z.infer<typeof LatestCaseSchema>;

export const PatientDetailSchema = z.object({
  id: IdSchema,
  displayId: z.string(),
  uniqueCode: z.string().nullable(),
  name: z.string(),
  gender: z.enum(GENDERS),
  ageYears: z.number().int().nullable(),
  ageMonths: z.number().int().nullable(),
  dob: IsoDateSchema.nullable(),
  contactNo: z.string().nullable(),
  bloodGroup: z.string().nullable(),
  heightCm: z.number().nullable(),
  weightKg: z.number().nullable(),
  category: z.enum(CATEGORIES).nullable(),
  isPwd: z.boolean().nullable(),
  pinCode: z.string().nullable(),
  address: z.string().nullable(),
  villageId: IdSchema,
  villageName: z.string(),
  blockId: IdSchema,
  blockName: z.string(),
  districtId: IdSchema,
  districtName: z.string(),
  stateId: IdSchema,
  stateName: z.string(),
  registeredByName: z.string(),
  createdAt: IsoDateTimeSchema,
  latestCase: LatestCaseSchema.nullable(),
});
export type PatientDetail = z.infer<typeof PatientDetailSchema>;

export const PatientHistoryItemSchema = z.object({
  appointmentId: IdSchema,
  appointmentDate: IsoDateSchema,
  doctorName: z.string().nullable(),
  caseStatus: z.enum(CASE_STATUSES),
  symptoms: z.array(z.string()),
  diseases: z.array(z.string()),
  medicines: z.array(MedicineLineSchema),
  doctorRemarks: z.string().nullable(),
});
export type PatientHistoryItem = z.infer<typeof PatientHistoryItemSchema>;

export const OpdCardSchema = z.object({
  patient: PatientDetailSchema,
  doctor: z
    .object({
      name: z.string(),
      registrationNo: z.string().nullable(),
      signatureUrl: z.string().nullable(),
    })
    .nullable(),
  partner: z.object({
    name: z.string(),
    shortName: z.string(),
    logoUrl: z.string().nullable(),
    techPartnerName: z.string(),
  }),
});
export type OpdCard = z.infer<typeof OpdCardSchema>;
