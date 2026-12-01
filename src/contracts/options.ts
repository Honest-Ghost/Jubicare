/**
 * Option lists and display labels (07 §3). Lists marked [ASSUMPTION] are logged in
 * docs/ASSUMPTIONS.md (A-11, A-13). Zod-free so the UI can import them cheaply.
 */
import type {
  ActivityStatus,
  Applicable,
  AssignmentStatus,
  CallOutcome,
  CaseStatus,
  Category,
  DeliveryStatus,
  DeviceKey,
  DeviceStatus,
  DosageForm,
  FeeType,
  Gender,
  MedicineRequestStatus,
  Role,
  StaffStatus,
  Trimester,
} from './enums';

export interface OptionItem<T extends string = string> {
  readonly value: T;
  readonly label: string;
}

/** Turns a label map into an ordered option list (keeps one source per list). */
export function toOptions<T extends string>(labels: Readonly<Record<T, string>>): OptionItem<T>[] {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

// [ASSUMPTION A-11]
export const EMPLOYMENT_LABELS = {
  FARMER: 'Farmer',
  AGRI_LABOUR: 'Agricultural Labour',
  DAILY_WAGE: 'Daily Wage Labour',
  PRIVATE_JOB: 'Private Job',
  GOVT_JOB: 'Government Job',
  SELF_EMPLOYED: 'Self Employed',
  HOMEMAKER: 'Homemaker',
  STUDENT: 'Student',
  UNEMPLOYED: 'Unemployed',
  OTHER: 'Other',
} as const;
export type Employment = keyof typeof EMPLOYMENT_LABELS;
export const EMPLOYMENT_VALUES = Object.keys(EMPLOYMENT_LABELS) as [Employment, ...Employment[]];

// [ASSUMPTION A-11] monthly household income
export const INCOME_LABELS = {
  BELOW_5K: 'Below ₹5,000',
  FROM_5K_TO_10K: '₹5,000–10,000',
  FROM_10K_TO_20K: '₹10,000–20,000',
  ABOVE_20K: 'Above ₹20,000',
} as const;
export type Income = keyof typeof INCOME_LABELS;
export const INCOME_VALUES = Object.keys(INCOME_LABELS) as [Income, ...Income[]];

// [ASSUMPTION A-13]
export const ACTIVITY_TYPE_LABELS = {
  HEALTH_EDUCATION: 'Health Education',
  AWARENESS_SESSION: 'Awareness Session',
  SCREENING_CAMP: 'Screening Camp',
  TRAINING: 'Training',
  OTHER: 'Other',
} as const;
export type ActivityType = keyof typeof ACTIVITY_TYPE_LABELS;
export const ACTIVITY_TYPE_VALUES = Object.keys(ACTIVITY_TYPE_LABELS) as [
  ActivityType,
  ...ActivityType[],
];

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const GENDER_LABELS: Readonly<Record<Gender, string>> = {
  MALE: 'Male',
  FEMALE: 'Female',
  OTHER: 'Other',
};
export const CATEGORY_LABELS: Readonly<Record<Category, string>> = {
  GENERAL: 'General',
  NA: 'N/A',
  OBC: 'OBC',
  SC: 'SC',
  ST: 'ST',
};
export const ROLE_LABELS: Readonly<Record<Role, string>> = {
  ADMIN: 'Admin',
  COUNSELLOR: 'Counsellor',
  DOCTOR: 'Doctor',
  PHARMACIST: 'Pharmacist',
};
export const STAFF_STATUS_LABELS: Readonly<Record<StaffStatus, string>> = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
};
export const APPLICABLE_LABELS: Readonly<Record<Applicable, string>> = {
  BOTH: 'Both',
  WEB: 'Web',
  MOBILE: 'Mobile',
};
export const FEE_TYPE_LABELS: Readonly<Record<FeeType, string>> = { PAID: 'Paid', FREE: 'Free' };
export const ASSIGNMENT_LABELS: Readonly<Record<AssignmentStatus, string>> = {
  ASSIGNED: 'Assigned',
  NOT_ASSIGNED: 'Not Assigned',
};
export const CASE_STATUS_LABELS: Readonly<Record<CaseStatus, string>> = {
  PENDING: 'Pending',
  ATTENDED: 'Attended',
};
export const DELIVERY_STATUS_LABELS: Readonly<Record<DeliveryStatus, string>> = {
  NONE: '—',
  NOT_REQUIRED: 'Not required',
  PENDING: 'Pending delivery',
  DELIVERED: 'Delivered',
};
export const MEDICINE_REQUEST_STATUS_LABELS: Readonly<Record<MedicineRequestStatus, string>> = {
  REQUESTED: 'Requested',
  DISPATCHED: 'Dispatched',
  DELIVERED: 'Delivered',
};
export const ACTIVITY_STATUS_LABELS: Readonly<Record<ActivityStatus, string>> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
};
export const DEVICE_STATUS_LABELS: Readonly<Record<DeviceStatus, string>> = {
  WORKING: 'Working',
  NOT_WORKING: 'Not Working',
  NA: 'N/A',
  PURCHASE_REQUESTED: 'Purchase Requested',
};
export const DEVICE_LABELS: Readonly<Record<DeviceKey, string>> = {
  bpMachine: 'Sphygmomanometer (BP)',
  sugarMachine: 'Glucometer (Sugar)',
  hemoglobinMachine: 'Haemoglobinometer',
  weightMachine: 'Weighing Machine',
};
/** Requisition dosage forms (old-app parity). */
export const DOSAGE_FORM_LABELS: Readonly<Record<DosageForm, string>> = {
  TAB: 'Tab',
  CAP: 'Cap',
  SYRUP: 'Syrup',
  SUSPENSION: 'Suspension',
  INJECTION: 'Injection',
  DROPS: 'Drops',
  OINTMENT: 'Ointment',
  CREAM: 'Cream',
  GEL: 'Gel',
  SACHET: 'Sachet',
  INHALER: 'Inhaler',
  OTHER: 'Other',
};
export const TRIMESTER_LABELS: Readonly<Record<Trimester, string>> = {
  FIRST: 'First',
  SECOND: 'Second',
  THIRD: 'Third',
};
export const CALL_OUTCOME_LABELS: Readonly<Record<CallOutcome, string>> = {
  NOT_CALLED: 'Not called',
  CONNECTED: 'Connected',
  NO_ANSWER: 'No answer',
  SWITCHED_OFF: 'Switched off',
  WRONG_NUMBER: 'Wrong number',
};

/** Static lists shipped in `GET /master/bundle` for offline forms. */
export const STATIC_OPTION_LISTS = {
  employment: toOptions(EMPLOYMENT_LABELS),
  income: toOptions(INCOME_LABELS),
  activityTypes: toOptions(ACTIVITY_TYPE_LABELS),
  bloodGroups: BLOOD_GROUPS.map((value) => ({ value, label: value })),
  categories: toOptions(CATEGORY_LABELS),
} as const;
