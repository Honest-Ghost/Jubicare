/**
 * Validation constants, limits and conventions (02 §6, 07 §3). Shared by Zod schemas,
 * Angular validators and the mock services so a limit is defined exactly once.
 */

export const API_VERSION_PREFIX = '/api/v1';

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_PAGE_SIZE: 25,
  MAX_PAGE_SIZE: 100,
  PAGE_SIZE_OPTIONS: [10, 25, 50] as const,
} as const;

/** Max rows returned by unpaginated searchable option lookups. */
export const OPTIONS_SEARCH_LIMIT = 50;

export const PATTERNS = {
  MOBILE: /^[6-9]\d{9}$/,
  AADHAAR: /^\d{12}$/,
  PIN_CODE: /^\d{6}$/,
  ID: /^\d+$/,
  ISO_DATE: /^\d{4}-\d{2}-\d{2}$/,
  ISO_MONTH: /^\d{4}-(0[1-9]|1[0-2])$/,
  /** One part of the 3-part Unique Code [ASSUMPTION A-10]. */
  CODE_PART: /^[A-Za-z0-9]{1,20}$/,
  USERNAME: /^[A-Za-z0-9._-]{3,100}$/,
} as const;

export interface NumericRange {
  readonly min: number;
  readonly max: number;
}

export const LIMITS = {
  AGE_YEARS: { min: 0, max: 120 },
  AGE_MONTHS: { min: 0, max: 11 },
  HEIGHT_CM: { min: 30, max: 250 },
  WEIGHT_KG: { min: 1, max: 300 },
  FEES_AMOUNT: { min: 0, max: 100000 },
  TOTAL_MEMBERS: { min: 1, max: 50 },
  PRESCRIPTION_QTY: { min: 1, max: 999 },
  STOCK_QTY: { min: 0, max: 1000000 },
  DOSAGE_MG: { min: 0.01, max: 100000 },
  CUSTOM_MEDICINE_NAME: { min: 2, max: 100 },
  REQUISITION_LINES_MAX: 50,
  KM: { min: 0, max: 9999999 },
  COLLECTION: { min: 0, max: 10000000 },
  HEADCOUNT: { min: 0, max: 100000 },
  PASSWORD_MIN_LENGTH: 8,
  NAME_MAX: 200,
  TEXT_MAX: 1000,
  REMARKS_MAX: 2000,
  TOPIC_MAX: 300,
  MAX_PHOTOS: 3,
} as const satisfies Record<string, NumericRange | number>;

/** Vital sign ranges (07 §3). BP high must also exceed BP low. */
export const VITAL_RANGES = {
  bpLow: { min: 30, max: 150 },
  bpHigh: { min: 60, max: 260 },
  sugarMgdl: { min: 20, max: 700 },
  temperatureF: { min: 90, max: 110 },
  spo2: { min: 50, max: 100 },
  pulseBpm: { min: 30, max: 220 },
  hemoglobin: { min: 3, max: 20 },
} as const satisfies Record<string, NumericRange>;
export type VitalKey = keyof typeof VITAL_RANGES;
export const VITAL_KEYS = Object.keys(VITAL_RANGES) as VitalKey[];

export const VITAL_LABELS: Readonly<Record<VitalKey, { label: string; unit: string }>> = {
  bpLow: { label: 'BP Low', unit: 'mmHg' },
  bpHigh: { label: 'BP High', unit: 'mmHg' },
  sugarMgdl: { label: 'Sugar', unit: 'mg/dl' },
  temperatureF: { label: 'Temperature', unit: '°F' },
  spo2: { label: 'Blood Oxygen Level (SpO2)', unit: '%' },
  pulseBpm: { label: 'Pulse', unit: 'BPM' },
  hemoglobin: { label: 'Hemoglobin (Hb)', unit: 'g/dl' },
};

/** Age bands used by the dashboard age chart (03 §2). `max` is inclusive. */
export const AGE_BANDS = [
  { label: '0-17', min: 0, max: 17 },
  { label: '18-24', min: 18, max: 24 },
  { label: '25-34', min: 25, max: 34 },
  { label: '35-44', min: 35, max: 44 },
  { label: '45-54', min: 45, max: 54 },
  { label: '55-64', min: 55, max: 64 },
  { label: '65+', min: 65, max: 200 },
] as const;

export const TIMEZONE = 'Asia/Kolkata';
export const DATE_FORMATS = {
  LIST: 'dd-MM-yyyy',
  PROFILE: 'dd-MMM-yyyy',
  FILE_STAMP: 'yyyyMMdd',
} as const;

/** Patients AUTO_INCREMENT start so displayed IDs look like the original (03 §0). */
export const PATIENT_ID_START = 1618001;
/** Medicine request code = first 3 letters of district + (offset + id), e.g. CHI2884. */
export const MEDICINE_REQUEST_CODE_OFFSET = 1000;

export const SESSION = {
  /** Short in the mock so the refresh path is exercised (07 §3). */
  ACCESS_TOKEN_TTL_SEC: 300,
  REFRESH_TOKEN_TTL_DAYS: 7,
  CAPTCHA_TTL_SEC: 120,
  CAPTCHA_LENGTH: 4,
} as const;

export const LOGIN_THROTTLE = {
  WINDOW_MINUTES: 15,
  MAX_ATTEMPTS_PER_WINDOW: 5,
  LOCK_AFTER_FAILURES: 10,
  LOCK_MINUTES: 15,
} as const;

export const UPLOADS = {
  MAX_BYTES: 5 * 1024 * 1024,
  ALLOWED_MIME: ['image/jpeg', 'image/png', 'image/webp'] as const,
  COMPRESS_MAX_PX: 1600,
  JPEG_QUALITY: 0.8,
} as const;

/** CSV cells starting with these characters are prefixed to block formula injection. */
export const CSV_FORMULA_PREFIXES = ['=', '+', '-', '@'] as const;

/** Generic message for every failed login (never reveal which field was wrong). */
export const LOGIN_FAILED_MESSAGE = 'Invalid credentials or captcha';
