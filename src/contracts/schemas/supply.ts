/** Dispensing, stock and medicine-request contracts (04 §6). */
import { z } from 'zod';
import {
  DELIVERY_STATUSES,
  DISPENSING_FILTERS,
  DOSAGE_FORMS,
  GENDERS,
  MEDICINE_REQUEST_STATUSES,
} from '../enums';
import { LIMITS } from '../constants';
import {
  IdSchema,
  IsoDateSchema,
  IsoDateTimeSchema,
  ListQueryShape,
  PageMetaSchema,
  decimalInRange,
  intInRange,
} from './common';

export const DispensingSummarySchema = z.object({
  delivered: z.number().int(),
  pending: z.number().int(),
});
export type DispensingSummary = z.infer<typeof DispensingSummarySchema>;

export const DispensingListQuerySchema = z.object({
  ...ListQueryShape,
  status: z.enum(DISPENSING_FILTERS).optional(),
});
export type DispensingListQuery = z.infer<typeof DispensingListQuerySchema>;

export const DispensingRowSchema = z.object({
  caseId: IdSchema,
  patientId: IdSchema,
  patientName: z.string(),
  gender: z.enum(GENDERS),
  ageYears: z.number().int().nullable(),
  villageName: z.string(),
  appointmentDate: IsoDateSchema,
  doctorName: z.string().nullable(),
  lineCount: z.number().int(),
  /** Diagnosed diseases, comma-separated (null when the doctor recorded none). */
  diagnosis: z.string().nullable(),
  deliveryStatus: z.enum(DELIVERY_STATUSES),
  deliveredAt: IsoDateTimeSchema.nullable(),
});
export type DispensingRow = z.infer<typeof DispensingRowSchema>;

export const CaseIdParamsSchema = z.object({ caseId: IdSchema });

export const StockWarningSchema = z.object({
  medicineId: IdSchema,
  medicineName: z.string(),
  requested: z.number().int(),
  available: z.number().int(),
});
export type StockWarning = z.infer<typeof StockWarningSchema>;

export const DeliverResultSchema = z.object({
  caseId: IdSchema,
  deliveryStatus: z.enum(DELIVERY_STATUSES),
  deliveredAt: IsoDateTimeSchema,
  /** Lines whose stock was insufficient (delivery still allowed, stock floors at 0). */
  stockWarnings: z.array(StockWarningSchema),
});
export type DeliverResult = z.infer<typeof DeliverResultSchema>;

export const StockListQuerySchema = z.object(ListQueryShape);
export const StockRowSchema = z.object({
  medicineId: IdSchema,
  medicineName: z.string(),
  quantity: z.number().int(),
  updatedAt: IsoDateTimeSchema.nullable(),
});
export type StockRow = z.infer<typeof StockRowSchema>;
export const MedicineIdParamsSchema = z.object({ medicineId: IdSchema });
export const StockUpdateSchema = z.strictObject({
  quantity: intInRange(LIMITS.STOCK_QTY, 'Quantity'),
});
export type StockUpdate = z.infer<typeof StockUpdateSchema>;

export const MedicineRequestListQuerySchema = z.object({
  ...ListQueryShape,
  status: z.enum(MEDICINE_REQUEST_STATUSES).optional(),
  stateId: IdSchema.optional(),
  districtId: IdSchema.optional(),
});
export type MedicineRequestListQuery = z.infer<typeof MedicineRequestListQuerySchema>;

export const MedicineRequestCountsSchema = z.object({
  requested: z.number().int(),
  dispatched: z.number().int(),
  delivered: z.number().int(),
});
export type MedicineRequestCounts = z.infer<typeof MedicineRequestCountsSchema>;
/** List meta carries live tab counts (AD-17). */
export const MedicineRequestPageMetaSchema = PageMetaSchema.extend({
  counts: MedicineRequestCountsSchema,
});

export const MedicineRequestRowSchema = z.object({
  id: IdSchema,
  code: z.string(),
  requestedByName: z.string(),
  stateName: z.string(),
  districtName: z.string(),
  requestedAt: IsoDateTimeSchema,
  status: z.enum(MEDICINE_REQUEST_STATUSES),
  itemCount: z.number().int(),
});
export type MedicineRequestRow = z.infer<typeof MedicineRequestRowSchema>;

export const MedicineRequestDetailSchema = MedicineRequestRowSchema.extend({
  dispatchedAt: IsoDateTimeSchema.nullable(),
  deliveredAt: IsoDateTimeSchema.nullable(),
  items: z.array(
    z.object({
      /** null when the pharmacist typed a medicine that is not in the master list. */
      medicineId: IdSchema.nullable(),
      medicineName: z.string(),
      quantity: z.number().int(),
      /** null on requests created before dosage was captured. */
      dosageForm: z.enum(DOSAGE_FORMS).nullable(),
      dosageMg: z.number().nullable(),
    }),
  ),
  history: z.array(
    z.object({
      fromStatus: z.enum(MEDICINE_REQUEST_STATUSES).nullable(),
      toStatus: z.enum(MEDICINE_REQUEST_STATUSES),
      changedByName: z.string(),
      changedAt: IsoDateTimeSchema,
    }),
  ),
});
export type MedicineRequestDetail = z.infer<typeof MedicineRequestDetailSchema>;

/** Same medicine (id or typed name) + form + strength counts as a duplicate line. */
export function requisitionLineKey(i: {
  medicineId?: string | null;
  medicineName?: string | null;
  dosageForm?: string | null;
  dosageMg?: number | null;
}): string {
  const med = i.medicineId
    ? `id:${i.medicineId}`
    : `name:${(i.medicineName ?? '').trim().toLowerCase()}`;
  return `${med}|${i.dosageForm ?? ''}|${i.dosageMg ?? ''}`;
}

export const RequisitionLineSchema = z
  .strictObject({
    medicineId: IdSchema.nullish(),
    medicineName: z
      .string()
      .trim()
      .min(LIMITS.CUSTOM_MEDICINE_NAME.min, { error: 'Enter the medicine name' })
      .max(LIMITS.CUSTOM_MEDICINE_NAME.max)
      .nullish(),
    dosageForm: z.enum(DOSAGE_FORMS, { error: 'Select a dosage form' }),
    dosageMg: decimalInRange(LIMITS.DOSAGE_MG, 'Dosage'),
    quantity: intInRange(LIMITS.PRESCRIPTION_QTY, 'Quantity'),
  })
  .refine((i) => Boolean(i.medicineId) !== Boolean(i.medicineName), {
    error: 'Select a medicine or type its name',
    path: ['medicineId'],
  });
export type RequisitionLine = z.infer<typeof RequisitionLineSchema>;

export const MedicineRequestCreateSchema = z
  .strictObject({
    items: z
      .array(RequisitionLineSchema)
      .min(1, { error: 'Add at least one medicine' })
      .max(LIMITS.REQUISITION_LINES_MAX),
  })
  .refine((r) => new Set(r.items.map(requisitionLineKey)).size === r.items.length, {
    error: 'Each medicine can only be requested once',
    path: ['items'],
  });
export type MedicineRequestCreate = z.infer<typeof MedicineRequestCreateSchema>;

export const MedicineRequestTransitionSchema = z.strictObject({
  to: z.enum(MEDICINE_REQUEST_STATUSES),
});
export type MedicineRequestTransition = z.infer<typeof MedicineRequestTransitionSchema>;
