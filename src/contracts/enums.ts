/**
 * Closed value sets shared by the API, the mock backend and the UI.
 * Each set mirrors a MySQL ENUM in docs/03_DATA_MODEL.md. Zod-free on purpose so the
 * Angular bundle can import it without pulling the validation library.
 */

export const ROLES = ['ADMIN', 'COUNSELLOR', 'DOCTOR', 'PHARMACIST'] as const;
export type Role = (typeof ROLES)[number];

export const FIELD_ROLES = ['COUNSELLOR', 'DOCTOR', 'PHARMACIST'] as const;
export type StaffRole = (typeof FIELD_ROLES)[number];

/** URL segment used by `/staff/:role` endpoints. */
export const STAFF_ROLE_SLUGS = ['doctors', 'counsellors', 'pharmacists'] as const;
export type StaffRoleSlug = (typeof STAFF_ROLE_SLUGS)[number];

export const STAFF_SLUG_TO_ROLE: Readonly<Record<StaffRoleSlug, StaffRole>> = {
  doctors: 'DOCTOR',
  counsellors: 'COUNSELLOR',
  pharmacists: 'PHARMACIST',
};

export const GENDERS = ['MALE', 'FEMALE', 'OTHER'] as const;
export type Gender = (typeof GENDERS)[number];

export const ASSIGNMENT_STATUSES = ['ASSIGNED', 'NOT_ASSIGNED'] as const;
export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number];

export const CASE_STATUSES = ['PENDING', 'ATTENDED'] as const;
export type CaseStatus = (typeof CASE_STATUSES)[number];

export const DELIVERY_STATUSES = ['NONE', 'NOT_REQUIRED', 'PENDING', 'DELIVERED'] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

/** Filter values accepted by `GET /dispensing`. */
export const DISPENSING_FILTERS = ['PENDING', 'DELIVERED'] as const;
export type DispensingFilter = (typeof DISPENSING_FILTERS)[number];

export const MEDICINE_REQUEST_STATUSES = ['REQUESTED', 'DISPATCHED', 'DELIVERED'] as const;
export type MedicineRequestStatus = (typeof MEDICINE_REQUEST_STATUSES)[number];

export const ACTIVITY_STATUSES = ['DRAFT', 'SUBMITTED'] as const;
export type ActivityStatus = (typeof ACTIVITY_STATUSES)[number];

export const DEVICE_STATUSES = ['WORKING', 'NOT_WORKING', 'NA', 'PURCHASE_REQUESTED'] as const;
export type DeviceStatus = (typeof DEVICE_STATUSES)[number];

export const DEVICE_KEYS = [
  'bpMachine',
  'sugarMachine',
  'hemoglobinMachine',
  'weightMachine',
] as const;
export type DeviceKey = (typeof DEVICE_KEYS)[number];

export const TRIMESTERS = ['FIRST', 'SECOND', 'THIRD'] as const;
export type Trimester = (typeof TRIMESTERS)[number];

export const CALL_OUTCOMES = [
  'NOT_CALLED',
  'CONNECTED',
  'NO_ANSWER',
  'SWITCHED_OFF',
  'WRONG_NUMBER',
] as const;
export type CallOutcome = (typeof CALL_OUTCOMES)[number];

export const FEE_TYPES = ['PAID', 'FREE'] as const;
export type FeeType = (typeof FEE_TYPES)[number];

export const CATEGORIES = ['GENERAL', 'NA', 'OBC', 'SC', 'ST'] as const;
export type Category = (typeof CATEGORIES)[number];

export const STAFF_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export type StaffStatus = (typeof STAFF_STATUSES)[number];

export const APPLICABLE_VALUES = ['BOTH', 'WEB', 'MOBILE'] as const;
export type Applicable = (typeof APPLICABLE_VALUES)[number];

export const ATTACHMENT_KINDS = [
  'PROFILE_IMAGE',
  'SIGNATURE',
  'PRESCRIPTION',
  'ACTIVITY_PHOTO',
  'ATTENDANCE_PHOTO',
] as const;
export type AttachmentKind = (typeof ATTACHMENT_KINDS)[number];

export const MASTER_ENTITIES = [
  'states',
  'districts',
  'blocks',
  'villages',
  'diseases',
  'symptoms',
  'medicines',
] as const;
export type MasterEntity = (typeof MASTER_ENTITIES)[number];

/** Requisition dosage forms (old-app parity). */
export const DOSAGE_FORMS = [
  'TAB',
  'CAP',
  'SYRUP',
  'SUSPENSION',
  'INJECTION',
  'DROPS',
  'OINTMENT',
  'CREAM',
  'GEL',
  'SACHET',
  'INHALER',
  'OTHER',
] as const;
export type DosageForm = (typeof DOSAGE_FORMS)[number];

export const ATTENDANCE_STATES = ['PENDING', 'DONE'] as const;
export type AttendanceState = (typeof ATTENDANCE_STATES)[number];

export const CHART_KEYS = [
  'gender',
  'age',
  'location',
  'pregnant',
  'pregnant-trimester',
  'pregnant-call-status',
  'disease',
  'doctor',
  'last-7-days',
] as const;
export type ChartKey = (typeof CHART_KEYS)[number];

export const ERROR_CODES = [
  'VALIDATION_ERROR',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'INVALID_STATE',
  'CAPTCHA_INVALID',
  'RATE_LIMITED',
  'INTERNAL',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

/** HTTP status for every error code (04 header). */
export const ERROR_HTTP_STATUS: Readonly<Record<ErrorCode, number>> = {
  VALIDATION_ERROR: 422,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INVALID_STATE: 409,
  CAPTCHA_INVALID: 400,
  RATE_LIMITED: 429,
  INTERNAL: 500,
};
