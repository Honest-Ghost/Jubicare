/** Dashboard (04 §8), home summaries (04 §9) and uploads (04 §10). */
import { z } from 'zod';
import { ATTACHMENT_KINDS, ATTENDANCE_STATES, CHART_KEYS } from '../enums';
import { IdSchema, IsoDateSchema, IsoDateTimeSchema } from './common';

export const DashboardQuerySchema = z.object({
  stateId: IdSchema.optional(),
  districtId: IdSchema.optional(),
  blockId: IdSchema.optional(),
  fromDate: IsoDateSchema.optional(),
  toDate: IsoDateSchema.optional(),
});
export type DashboardQuery = z.infer<typeof DashboardQuerySchema>;

export const DashboardSummarySchema = z.object({
  states: z.number().int(),
  districts: z.number().int(),
  mmu: z.number().int(),
  doctors: z.number().int(),
  appointments: z.number().int(),
  campActivities: z.number().int(),
  pregnantWomen: z.number().int(),
  snapshot: z.object({
    locations: z.number().int(),
    doctors: z.number().int(),
    patients: z.number().int(),
    lastUpdated: IsoDateTimeSchema,
  }),
});
export type DashboardSummary = z.infer<typeof DashboardSummarySchema>;

export const ChartKeySchema = z.enum(CHART_KEYS);
export const ChartKeyParamsSchema = z.object({ key: ChartKeySchema });

export const ChartSeriesSchema = z.object({ name: z.string(), data: z.array(z.number()) });
export const ChartDataSchema = z.object({
  total: z.number().int(),
  labels: z.array(z.string()),
  series: z.array(ChartSeriesSchema),
});
export type ChartData = z.infer<typeof ChartDataSchema>;

export const LocationChartSchema = z.object({
  total: z.number().int(),
  rows: z.array(z.object({ location: z.string(), count: z.number().int() })),
});
export type LocationChart = z.infer<typeof LocationChartSchema>;

/** `location` returns a table; every other key returns labelled series. */
export const ChartResponseSchema = z.union([ChartDataSchema, LocationChartSchema]);
export type ChartResponse = z.infer<typeof ChartResponseSchema>;

/** `GET /home/summary` is role-aware; `role` discriminates the shapes. */
export const HomeSummarySchema = z.discriminatedUnion('role', [
  z.object({
    role: z.literal('COUNSELLOR'),
    appointments: z.number().int(),
    doctorToAddress: z.number().int(),
    medicineToBeDelivered: z.number().int(),
    attendance: z.enum(ATTENDANCE_STATES),
    /** Appointments dated today in scope. */
    registeredToday: z.number().int(),
    /** Cases in scope a doctor completed today. */
    completedToday: z.number().int(),
    /** Appointments dated in the last 7 days (incl. today). */
    registeredPast7Days: z.number().int(),
  }),
  z.object({
    role: z.literal('DOCTOR'),
    pendingPatients: z.number().int(),
    attendedCases: z.number().int(),
    completedToday: z.number().int(),
    completedPast7Days: z.number().int(),
  }),
  z.object({
    role: z.literal('PHARMACIST'),
    pendingDelivery: z.number().int(),
    delivered: z.number().int(),
    dispensedToday: z.number().int(),
    dispensedPast7Days: z.number().int(),
  }),
]);
export type HomeSummary = z.infer<typeof HomeSummarySchema>;
export type CounsellorHomeSummary = Extract<HomeSummary, { role: 'COUNSELLOR' }>;
export type DoctorHomeSummary = Extract<HomeSummary, { role: 'DOCTOR' }>;
export type PharmacistHomeSummary = Extract<HomeSummary, { role: 'PHARMACIST' }>;

export const AttachmentKindSchema = z.enum(ATTACHMENT_KINDS);
/** Multipart form fields of `POST /uploads` (the `file` part is validated separately). */
export const UploadFormSchema = z.object({ kind: AttachmentKindSchema });
export const UploadResultSchema = z.object({ id: IdSchema, url: z.string() });
export type UploadResult = z.infer<typeof UploadResultSchema>;
export const FileIdParamsSchema = z.object({ id: IdSchema });
export const IdParamsSchema = z.object({ id: IdSchema });
