/** Field operations contracts (04 §7): attendance, activities, device reports, pregnant women. */
import { z } from 'zod';
import {
  ACTIVITY_STATUSES,
  CALL_OUTCOMES,
  DEVICE_KEYS,
  DEVICE_STATUSES,
  GENDERS,
  TRIMESTERS,
} from '../enums';
import { ACTIVITY_TYPE_VALUES } from '../options';
import { LIMITS } from '../constants';
import {
  FileRefSchema,
  IdSchema,
  IsoDateSchema,
  IsoDateTimeSchema,
  IsoMonthSchema,
  ListQueryShape,
  PageMetaSchema,
  decimalInRange,
  intInRange,
} from './common';

const PhotoIdsSchema = z
  .array(IdSchema)
  .min(1, { error: 'Take at least one photo' })
  .max(LIMITS.MAX_PHOTOS, { error: `At most ${LIMITS.MAX_PHOTOS} photos` });

export const AttendanceUpsertSchema = z
  .strictObject({
    doctorPresent: z.boolean(),
    pharmacistPresent: z.boolean(),
    driverPresent: z.boolean(),
    districtId: IdSchema,
    villageId: IdSchema,
    totalCollection: decimalInRange(LIMITS.COLLECTION, 'Total collection'),
    mmuStartKm: decimalInRange(LIMITS.KM, 'MMU starting km'),
    mmuEndKm: decimalInRange(LIMITS.KM, 'MMU ending km'),
    photoIds: PhotoIdsSchema,
  })
  .refine((a) => a.doctorPresent || a.pharmacistPresent || a.driverPresent, {
    error: 'Mark at least one person present',
    path: ['doctorPresent'],
  })
  .refine((a) => a.mmuEndKm >= a.mmuStartKm, {
    error: 'Ending km must be greater than or equal to starting km',
    path: ['mmuEndKm'],
  });
export type AttendanceUpsert = z.infer<typeof AttendanceUpsertSchema>;

export const AttendanceLogSchema = z.object({
  id: IdSchema,
  logDate: IsoDateSchema,
  doctorPresent: z.boolean(),
  pharmacistPresent: z.boolean(),
  driverPresent: z.boolean(),
  districtId: IdSchema,
  districtName: z.string(),
  villageId: IdSchema,
  villageName: z.string(),
  totalCollection: z.number(),
  mmuStartKm: z.number(),
  mmuEndKm: z.number(),
  totalRunKm: z.number(),
  photos: z.array(FileRefSchema),
});
export type AttendanceLog = z.infer<typeof AttendanceLogSchema>;

const ActivityFieldsShape = {
  type: z.enum(ACTIVITY_TYPE_VALUES),
  villageId: IdSchema,
  topic: z.string().trim().min(1, { error: 'Topic is required' }).max(LIMITS.TOPIC_MAX),
  /** Old-app parity: where the camp was held, and its date (defaults to today server-side). */
  venue: z.string().trim().max(200).nullable().optional(),
  activityDate: IsoDateSchema.nullable().optional(),
  totalMale: intInRange(LIMITS.HEADCOUNT, 'Number of male'),
  totalFemale: intInRange(LIMITS.HEADCOUNT, 'Number of female'),
  photoIds: PhotoIdsSchema,
  status: z.enum(ACTIVITY_STATUSES),
};
export const ActivityCreateSchema = z.strictObject(ActivityFieldsShape);
export type ActivityCreate = z.infer<typeof ActivityCreateSchema>;
export const ActivityUpdateSchema = z.strictObject(ActivityFieldsShape).partial();
export type ActivityUpdate = z.infer<typeof ActivityUpdateSchema>;

export const ActivityListQuerySchema = z.object({
  ...ListQueryShape,
  stateId: IdSchema.optional(),
  districtId: IdSchema.optional(),
  status: z.enum(ACTIVITY_STATUSES).optional(),
});
export type ActivityListQuery = z.infer<typeof ActivityListQuerySchema>;

export const ActivityRowSchema = z.object({
  id: IdSchema,
  type: z.enum(ACTIVITY_TYPE_VALUES),
  topic: z.string(),
  venue: z.string().nullable(),
  activityDate: IsoDateSchema,
  villageId: IdSchema,
  villageName: z.string(),
  districtName: z.string(),
  stateName: z.string(),
  totalMale: z.number().int(),
  totalFemale: z.number().int(),
  status: z.enum(ACTIVITY_STATUSES),
  createdByName: z.string(),
  photos: z.array(FileRefSchema),
});
export type ActivityRow = z.infer<typeof ActivityRowSchema>;

const deviceFields = Object.fromEntries(
  DEVICE_KEYS.map((k) => [k, z.enum(DEVICE_STATUSES)]),
) as Record<
  (typeof DEVICE_KEYS)[number],
  z.ZodEnum<{ [K in (typeof DEVICE_STATUSES)[number]]: K }>
>;
export const DeviceReportUpsertSchema = z.strictObject(deviceFields);
export type DeviceReportUpsert = z.infer<typeof DeviceReportUpsertSchema>;
export const DeviceReportSchema = z.object({
  id: IdSchema,
  reportDate: IsoDateSchema,
  ...deviceFields,
});
export type DeviceReport = z.infer<typeof DeviceReportSchema>;

export const DeviceMonthlyQuerySchema = z.object({ month: IsoMonthSchema });
const statusCounts = z.record(z.enum(DEVICE_STATUSES), z.number().int());
export const DeviceMonthlySchema = z.object({
  rows: z.array(DeviceReportSchema),
  summary: z.record(z.enum(DEVICE_KEYS), statusCounts),
});
export type DeviceMonthly = z.infer<typeof DeviceMonthlySchema>;

export const PregnantListQuerySchema = z.object({
  ...ListQueryShape,
  stateId: IdSchema.optional(),
  districtId: IdSchema.optional(),
});
export type PregnantListQuery = z.infer<typeof PregnantListQuerySchema>;

export const PregnantRowSchema = z.object({
  id: IdSchema,
  patientId: IdSchema,
  displayId: z.string(),
  name: z.string(),
  gender: z.enum(GENDERS),
  appointmentDate: IsoDateSchema.nullable(),
  address: z.string(),
  symptoms: z.array(z.string()),
  diseases: z.array(z.string()),
  medicines: z.array(z.string()),
  contactNo: z.string().nullable(),
  addedBy: z.string(),
  trimester: z.enum(TRIMESTERS),
  callStatus: z.enum(CALL_OUTCOMES),
  createdAt: IsoDateTimeSchema,
});
export type PregnantRow = z.infer<typeof PregnantRowSchema>;

/** "My Attendance" self check-in (old-app parity): one per user per business day. */
export const CheckInCreateSchema = z
  .strictObject({
    photoId: IdSchema,
    latitude: z.number().min(-90).max(90).nullish(),
    longitude: z.number().min(-180).max(180).nullish(),
  })
  .refine((b) => (b.latitude == null) === (b.longitude == null), {
    error: 'Latitude and longitude go together',
    path: ['latitude'],
  });
export type CheckInCreate = z.infer<typeof CheckInCreateSchema>;

export const CheckInSchema = z.object({
  id: IdSchema,
  date: IsoDateSchema,
  checkedInAt: IsoDateTimeSchema,
  photo: FileRefSchema.nullable(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
});
export type CheckIn = z.infer<typeof CheckInSchema>;

export const CheckInListQuerySchema = z.object(ListQueryShape);
export const CheckInPageMetaSchema = PageMetaSchema.extend({
  /** Business "today" (Asia/Kolkata) as the server sees it. */
  today: IsoDateSchema,
  checkedInToday: z.boolean(),
});
export type CheckInPageMeta = z.infer<typeof CheckInPageMetaSchema>;
