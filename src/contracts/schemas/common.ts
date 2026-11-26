/** Shared building blocks for every contract schema (02 §6, 04 header). */
import { z } from 'zod';
import { ERROR_CODES } from '../enums';
import { PAGINATION, PATTERNS, VITAL_RANGES, type NumericRange } from '../constants';

/** IDs are strings in JSON (MySQL BIGINT UNSIGNED serialised as string). */
export const IdSchema = z.string().regex(PATTERNS.ID, { error: 'Must be a numeric id' });
export const IsoDateSchema = z.iso.date({ error: 'Use YYYY-MM-DD' });
export const IsoDateTimeSchema = z.iso.datetime({ error: 'Use an ISO-8601 UTC datetime' });
export const IsoMonthSchema = z.string().regex(PATTERNS.ISO_MONTH, { error: 'Use YYYY-MM' });
export const MobileSchema = z
  .string()
  .regex(PATTERNS.MOBILE, { error: 'Contact number must be 10 digits starting 6–9' });

/** Query-string boolean (`true` / `false`). */
export const QueryBooleanSchema = z.enum(['true', 'false']).transform((v) => v === 'true');

/** Integer in a closed range (used by vitals, ages, km…). */
export function intInRange(range: NumericRange, label: string): z.ZodNumber {
  return z
    .number({ error: `${label} must be a number` })
    .int({ error: `${label} must be a whole number` })
    .min(range.min, { error: `${label} must be at least ${range.min}` })
    .max(range.max, { error: `${label} must be at most ${range.max}` });
}

/** Decimal in a closed range. */
export function decimalInRange(range: NumericRange, label: string): z.ZodNumber {
  return z
    .number({ error: `${label} must be a number` })
    .min(range.min, { error: `${label} must be at least ${range.min}` })
    .max(range.max, { error: `${label} must be at most ${range.max}` });
}

/** Common list params: `page`, `pageSize`, `q`, `sort`, `format=csv` (04 header). */
export const ListQueryShape = {
  page: z.coerce.number().int().min(1).default(PAGINATION.DEFAULT_PAGE),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(PAGINATION.MAX_PAGE_SIZE)
    .default(PAGINATION.DEFAULT_PAGE_SIZE),
  q: z.string().trim().max(100).optional(),
  sort: z.string().max(50).optional(),
  format: z.literal('csv').optional(),
};
export const ListQuerySchema = z.object(ListQueryShape);
export type ListQuery = z.infer<typeof ListQuerySchema>;

export const LocationFilterShape = {
  stateId: IdSchema.optional(),
  districtId: IdSchema.optional(),
  blockId: IdSchema.optional(),
  villageId: IdSchema.optional(),
};
export const DateRangeShape = {
  fromDate: IsoDateSchema.optional(),
  toDate: IsoDateSchema.optional(),
};

export const PageMetaSchema = z.object({
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});
export type PageMeta = z.infer<typeof PageMetaSchema>;

/** `{ data }` success envelope. */
export function dataEnvelope<T extends z.ZodType>(data: T) {
  return z.object({ data });
}

/** `{ data: [...], meta }` paginated envelope. */
export function pageEnvelope<T extends z.ZodType>(row: T, meta: z.ZodType = PageMetaSchema) {
  return z.object({ data: z.array(row), meta });
}

export const ErrorDetailSchema = z.object({ field: z.string(), message: z.string() });
export type ErrorDetail = z.infer<typeof ErrorDetailSchema>;
export const ErrorEnvelopeSchema = z.object({
  error: z.object({
    code: z.enum(ERROR_CODES),
    message: z.string(),
    details: z.array(ErrorDetailSchema).optional(),
    requestId: z.string(),
  }),
});
export type ErrorEnvelope = z.infer<typeof ErrorEnvelopeSchema>;

/** `{ id, name }` row used by dropdowns and chips. */
export const OptionSchema = z.object({ id: IdSchema, name: z.string() });
export type IdName = z.infer<typeof OptionSchema>;

export const FileRefSchema = z.object({ id: IdSchema, url: z.string() });
export type FileRef = z.infer<typeof FileRefSchema>;

const vital = (key: keyof typeof VITAL_RANGES, label: string, isInt: boolean) =>
  (isInt ? intInRange(VITAL_RANGES[key], label) : decimalInRange(VITAL_RANGES[key], label))
    .nullable()
    .optional();

/** Seven optional vitals captured at intake (CO-05) and edited by the doctor (DR-04). */
export const VitalsSchema = z
  .object({
    bpLow: vital('bpLow', 'BP Low', true),
    bpHigh: vital('bpHigh', 'BP High', true),
    sugarMgdl: vital('sugarMgdl', 'Sugar', false),
    temperatureF: vital('temperatureF', 'Temperature', false),
    spo2: vital('spo2', 'SpO2', true),
    pulseBpm: vital('pulseBpm', 'Pulse', true),
    hemoglobin: vital('hemoglobin', 'Hemoglobin', false),
  })
  .refine((v) => v.bpLow == null || v.bpHigh == null || v.bpHigh > v.bpLow, {
    error: 'BP High must be greater than BP Low',
    path: ['bpHigh'],
  });
export type Vitals = z.infer<typeof VitalsSchema>;

/** Patient age is captured either as years(+months) or as a date of birth. */
export const AgeOrDobShape = {
  ageYears: z.number().int().min(0).max(120).nullable().optional(),
  ageMonths: z.number().int().min(0).max(11).nullable().optional(),
  dob: IsoDateSchema.nullable().optional(),
};
export function hasAgeOrDob(v: { ageYears?: number | null; dob?: string | null }): boolean {
  return v.ageYears != null || v.dob != null;
}
export const AGE_OR_DOB_ISSUE = { error: 'Enter the age or the date of birth', path: ['ageYears'] };
