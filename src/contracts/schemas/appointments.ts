/** Appointments & cases contracts (04 §5). Case = Appointment (03 §0). */
import { z } from 'zod';
import {
  ASSIGNMENT_STATUSES,
  CASE_STATUSES,
  DELIVERY_STATUSES,
  FEE_TYPES,
  GENDERS,
  TRIMESTERS,
} from '../enums';
import { LIMITS } from '../constants';
import {
  AGE_OR_DOB_ISSUE,
  AgeOrDobShape,
  DateRangeShape,
  hasAgeOrDob,
  IdSchema,
  IsoDateSchema,
  IsoDateTimeSchema,
  ListQueryShape,
  MobileSchema,
  OptionSchema,
  VitalsSchema,
  intInRange,
} from './common';
import { AdvanceDetailsShape, CodePartSchema } from './patients';

export const NewPatientInputSchema = z
  .strictObject({
    name: z.string().trim().min(1, { error: 'Name is required' }).max(LIMITS.NAME_MAX),
    gender: z.enum(GENDERS),
    ...AgeOrDobShape,
    contactNo: MobileSchema.nullable().optional(),
    codePart1: CodePartSchema.nullable().optional(),
    codePart2: CodePartSchema.nullable().optional(),
    memberNo: z.number().int().min(1).max(LIMITS.TOTAL_MEMBERS.max).nullable().optional(),
    blockId: IdSchema,
    villageId: IdSchema,
    /** Optional "Advance details" (old-app parity), same rules as the family head. */
    ...AdvanceDetailsShape,
  })
  .refine(hasAgeOrDob, AGE_OR_DOB_ISSUE)
  .refine((p) => Boolean(p.contactNo) || Boolean(p.codePart1 && p.codePart2 && p.memberNo), {
    error: 'Please fill either contact number or unique code',
    path: ['contactNo'],
  });
export type NewPatientInput = z.input<typeof NewPatientInputSchema>;

export const ExistingPatientInputSchema = z.strictObject({ existingPatientId: IdSchema });

/** "Is patient pregnant?" (old-app parity): opens/refreshes the maternal-health record. */
export const PregnancyInputSchema = z.strictObject({
  trimester: z.enum(TRIMESTERS, { error: 'Select the trimester' }),
  lmpDate: IsoDateSchema.nullable().optional(),
});
export type PregnancyInput = z.infer<typeof PregnancyInputSchema>;

export const AppointmentCreateSchema = z
  .strictObject({
    patient: z.union([ExistingPatientInputSchema, NewPatientInputSchema]),
    symptomIds: z.array(IdSchema).default([]),
    vitals: VitalsSchema.optional(),
    sendPrescription: z.boolean().default(false),
    appointmentDate: IsoDateSchema,
    takingMedication: z.boolean().nullable().optional(),
    feeType: z.enum(FEE_TYPES),
    paidAmount: intInRange(LIMITS.FEES_AMOUNT, 'Paid amount').nullable().optional(),
    doctorId: IdSchema.nullable().optional(),
    previousPrescriptionId: IdSchema.nullable().optional(),
    patientRemarks: z.string().trim().max(LIMITS.TEXT_MAX).nullable().optional(),
    pregnancy: PregnancyInputSchema.nullable().optional(),
  })
  .refine((a) => a.feeType !== 'PAID' || a.paidAmount != null, {
    error: 'Paid amount is required when fees are paid',
    path: ['paidAmount'],
  });
export type AppointmentCreate = z.input<typeof AppointmentCreateSchema>;

export const AppointmentRowSchema = z.object({
  id: IdSchema,
  patientId: IdSchema,
  patientName: z.string(),
  gender: z.enum(GENDERS),
  ageYears: z.number().int().nullable(),
  contactNo: z.string().nullable(),
  uniqueCode: z.string().nullable(),
  villageName: z.string(),
  appointmentDate: IsoDateSchema,
  doctorId: IdSchema.nullable(),
  doctorName: z.string().nullable(),
  assignment: z.enum(ASSIGNMENT_STATUSES),
  caseStatus: z.enum(CASE_STATUSES),
  deliveryStatus: z.enum(DELIVERY_STATUSES),
  symptoms: z.array(z.string()),
});
export type AppointmentRow = z.infer<typeof AppointmentRowSchema>;
export const AppointmentCreatedSchema = z.object({
  appointment: AppointmentRowSchema,
  patientId: IdSchema,
});
export type AppointmentCreated = z.infer<typeof AppointmentCreatedSchema>;

export const AppointmentListQuerySchema = z.object({
  ...ListQueryShape,
  assignment: z.enum(ASSIGNMENT_STATUSES).optional(),
  villageId: IdSchema.optional(),
  code: z.string().trim().max(100).optional(),
  ...DateRangeShape,
});
export type AppointmentListQuery = z.infer<typeof AppointmentListQuerySchema>;

export const AppointmentStatusSummarySchema = z.object({
  assigned: z.number().int(),
  notAssigned: z.number().int(),
});
export type AppointmentStatusSummary = z.infer<typeof AppointmentStatusSummarySchema>;

export const AssignDoctorSchema = z.strictObject({ doctorId: IdSchema });
export type AssignDoctor = z.infer<typeof AssignDoctorSchema>;

/** `GET /cases/summary` is role-aware; `role` discriminates the two shapes. */
export const CaseSummarySchema = z.discriminatedUnion('role', [
  z.object({
    role: z.literal('COUNSELLOR'),
    totalAssigned: z.number().int(),
    attended: z.number().int(),
    notAttended: z.number().int(),
  }),
  z.object({ role: z.literal('DOCTOR'), pending: z.number().int(), attended: z.number().int() }),
]);
export type CaseSummary = z.infer<typeof CaseSummarySchema>;

export const PendingByDistrictSchema = z.array(
  z.object({ districtId: IdSchema, districtName: z.string(), count: z.number().int() }),
);
export type PendingByDistrict = z.infer<typeof PendingByDistrictSchema>;

export const CaseListQuerySchema = z.object({
  ...ListQueryShape,
  status: z.enum(CASE_STATUSES).optional(),
  districtId: IdSchema.optional(),
  villageId: IdSchema.optional(),
});
export type CaseListQuery = z.infer<typeof CaseListQuerySchema>;

export const CaseRowSchema = z.object({
  id: IdSchema,
  patientId: IdSchema,
  patientName: z.string(),
  gender: z.enum(GENDERS),
  ageYears: z.number().int().nullable(),
  villageName: z.string(),
  districtName: z.string(),
  appointmentDate: IsoDateSchema,
  doctorName: z.string().nullable(),
  caseStatus: z.enum(CASE_STATUSES),
  deliveryStatus: z.enum(DELIVERY_STATUSES),
  bpLow: z.number().nullable(),
  bpHigh: z.number().nullable(),
  prescriptionCount: z.number().int(),
});
export type CaseRow = z.infer<typeof CaseRowSchema>;

export const PrescriptionLineSchema = z.object({
  medicineId: IdSchema,
  medicineName: z.string(),
  quantity: z.number().int(),
});
export type PrescriptionLine = z.infer<typeof PrescriptionLineSchema>;

export const CaseDetailSchema = z.object({
  id: IdSchema,
  appointmentDate: IsoDateSchema,
  caseStatus: z.enum(CASE_STATUSES),
  attendedAt: IsoDateTimeSchema.nullable(),
  deliveryStatus: z.enum(DELIVERY_STATUSES),
  deliveredAt: IsoDateTimeSchema.nullable(),
  patient: z.object({
    id: IdSchema,
    name: z.string(),
    uniqueCode: z.string().nullable(),
    gender: z.enum(GENDERS),
    ageYears: z.number().int().nullable(),
    contactNo: z.string().nullable(),
    heightCm: z.number().nullable(),
    weightKg: z.number().nullable(),
    bloodGroup: z.string().nullable(),
    pinCode: z.string().nullable(),
    address: z.string().nullable(),
    stateName: z.string(),
    districtName: z.string(),
    blockName: z.string(),
    villageName: z.string(),
  }),
  counsellorName: z.string(),
  doctorId: IdSchema.nullable(),
  doctorName: z.string().nullable(),
  pharmacistName: z.string().nullable(),
  vitals: VitalsSchema,
  symptoms: z.array(OptionSchema),
  diseases: z.array(OptionSchema),
  prescription: z.array(PrescriptionLineSchema),
  doctorRemarks: z.string().nullable(),
  patientRemarks: z.string().nullable(),
  feeType: z.enum(FEE_TYPES),
  paidAmount: z.number().int().nullable(),
  takingMedication: z.boolean().nullable(),
  sendPrescription: z.boolean(),
});
export type CaseDetail = z.infer<typeof CaseDetailSchema>;

export const CaseSubmitSchema = z
  .strictObject({
    vitals: VitalsSchema.optional(),
    diseaseIds: z.array(IdSchema).min(1, { error: 'Select at least one disease' }),
    prescription: z.array(
      z.strictObject({
        medicineId: IdSchema,
        quantity: intInRange(LIMITS.PRESCRIPTION_QTY, 'Quantity'),
      }),
    ),
    doctorRemarks: z.string().trim().max(LIMITS.REMARKS_MAX).nullable().optional(),
    noMedicineConfirmed: z.boolean().optional(),
  })
  .refine((c) => new Set(c.prescription.map((l) => l.medicineId)).size === c.prescription.length, {
    error: 'Each medicine can only be prescribed once',
    path: ['prescription'],
  })
  .refine((c) => c.prescription.length > 0 || c.noMedicineConfirmed === true, {
    error: 'Add at least one medicine or confirm that no medicine is required',
    path: ['prescription'],
  });
export type CaseSubmit = z.input<typeof CaseSubmitSchema>;
