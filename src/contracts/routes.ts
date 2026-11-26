/**
 * The endpoint catalog: method, path pattern and allowed roles for every endpoint in
 * docs/04_API_CONTRACT.md. This table IS the RBAC matrix (04 §11). Zod-free, so the Angular
 * app can build URLs from it; the mock router and the OpenAPI generator join it with
 * `ENDPOINT_SCHEMAS` (same keys) for validation and documentation.
 */
import type { Role } from './enums';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH';
/** `public` = no token; `any` = any authenticated role; otherwise an explicit allow-list. */
export type RouteAccess = 'public' | 'any' | readonly Role[];

export interface RouteDef {
  readonly method: HttpMethod;
  readonly path: string;
  readonly access: RouteAccess;
  readonly tag: string;
  readonly summary: string;
}

const A = ['ADMIN'] as const;
const C = ['COUNSELLOR'] as const;
const D = ['DOCTOR'] as const;
const P = ['PHARMACIST'] as const;
const ALL = ['ADMIN', 'COUNSELLOR', 'DOCTOR', 'PHARMACIST'] as const;

/** Keeps the literal path type so `apiPath()` can type-check its params. */
const r = <P extends string>(
  method: HttpMethod,
  path: P,
  access: RouteAccess,
  tag: string,
  summary: string,
) => ({ method, path, access, tag, summary }) as const satisfies RouteDef;

export const API_ROUTES = {
  // §1 Auth
  authCaptcha: r('GET', '/auth/captcha', 'public', 'Auth', 'Get a login captcha challenge'),
  authLogin: r(
    'POST',
    '/auth/login',
    'public',
    'Auth',
    'Log in with username, password and captcha',
  ),
  authRefresh: r(
    'POST',
    '/auth/refresh',
    'public',
    'Auth',
    'Rotate the refresh token (cookie) and get a new access token',
  ),
  authLogout: r('POST', '/auth/logout', 'any', 'Auth', 'Revoke the refresh token'),
  authMe: r('GET', '/auth/me', 'any', 'Auth', 'Current user, partner branding, sponsors and scope'),
  // §2 Master data
  masterOptions: r(
    'GET',
    '/master/options/:entity',
    'any',
    'Master',
    'Unpaginated options for dropdowns',
  ),
  masterBundle: r('GET', '/master/bundle', 'any', 'Master', 'Offline master-data bundle'),
  masterList: r('GET', '/master/:entity', A, 'Master', 'List master rows (paginated, csv)'),
  masterCreate: r('POST', '/master/:entity', A, 'Master', 'Create a master row'),
  masterUpdate: r('PATCH', '/master/:entity/:id', A, 'Master', 'Update a master row'),
  // §3 Staff
  doctorOptions: r(
    'GET',
    '/staff/doctors/options',
    ['ADMIN', 'COUNSELLOR'],
    'Staff',
    'Active doctors in scope',
  ),
  staffList: r('GET', '/staff/:role', A, 'Staff', 'List staff of a role (csv)'),
  staffCreate: r('POST', '/staff/:role', A, 'Staff', 'Create user + staff profile'),
  staffDetail: r('GET', '/staff/:role/:id', A, 'Staff', 'Staff detail'),
  staffUpdate: r('PATCH', '/staff/:role/:id', A, 'Staff', 'Update staff profile'),
  staffResetPassword: r(
    'POST',
    '/staff/:role/:id/reset-password',
    A,
    'Staff',
    'Reset a staff password',
  ),
  staffSummary: r(
    'GET',
    '/staff/:role/:id/summary',
    A,
    'Staff',
    'Staff summary tiles (AD-07/AD-13)',
  ),
  staffPatients: r(
    'GET',
    '/staff/:role/:id/patients',
    A,
    'Staff',
    'Patients / pending cases of a staff member',
  ),
  // §4 Families & patients
  familyCreate: r('POST', '/families', C, 'Patients', 'Register a family and its head patient'),
  familyList: r('GET', '/families', C, 'Patients', 'List families in scope'),
  patientLookup: r(
    'GET',
    '/patients/lookup',
    C,
    'Patients',
    'Find patients by contact, code or name',
  ),
  patientList: r('GET', '/patients', ALL, 'Patients', 'List patients in scope (csv for admin)'),
  patientDetail: r('GET', '/patients/:id', ALL, 'Patients', 'Patient profile with latest case'),
  patientHistory: r(
    'GET',
    '/patients/:id/history',
    ['ADMIN', 'DOCTOR'],
    'Patients',
    'Previous appointments',
  ),
  patientOpdCard: r('GET', '/patients/:id/opd-card', A, 'Patients', 'Printable OPD card data'),
  patientReport: r(
    'GET',
    '/reports/patients',
    A,
    'Reports',
    'Patient report incl. national id (csv)',
  ),
  // §5 Appointments & cases
  appointmentStatusSummary: r(
    'GET',
    '/appointments/status-summary',
    C,
    'Appointments',
    'Assigned / not assigned counts',
  ),
  appointmentCreate: r('POST', '/appointments', C, 'Appointments', 'Book an appointment'),
  appointmentList: r('GET', '/appointments', C, 'Appointments', 'List appointments in scope'),
  appointmentAssign: r('PATCH', '/appointments/:id/assign', C, 'Appointments', 'Assign a doctor'),
  caseSummary: r(
    'GET',
    '/cases/summary',
    ['COUNSELLOR', 'DOCTOR'],
    'Cases',
    'Case counts (role-aware)',
  ),
  casePendingByDistrict: r(
    'GET',
    '/cases/pending-by-district',
    D,
    'Cases',
    'Pending cases grouped by district',
  ),
  caseList: r('GET', '/cases', ['DOCTOR', 'COUNSELLOR'], 'Cases', 'List cases'),
  caseDetail: r('GET', '/cases/:id', ALL, 'Cases', 'Full case'),
  caseSubmit: r('POST', '/cases/:id/submit', D, 'Cases', 'Submit a case (doctor, own case)'),
  // §6 Dispensing & supply
  dispensingSummary: r(
    'GET',
    '/dispensing/summary',
    ['PHARMACIST', 'COUNSELLOR'],
    'Dispensing',
    'Delivered / pending counts',
  ),
  dispensingList: r(
    'GET',
    '/dispensing',
    ['PHARMACIST', 'COUNSELLOR'],
    'Dispensing',
    'List dispensing cases',
  ),
  dispensingDeliver: r(
    'POST',
    '/dispensing/:caseId/deliver',
    P,
    'Dispensing',
    'Mark medicines delivered',
  ),
  stockList: r('GET', '/stock', P, 'Stock', 'Own stock incl. zero rows'),
  stockUpdate: r('PUT', '/stock/:medicineId', P, 'Stock', 'Set stock quantity'),
  medicineRequestList: r(
    'GET',
    '/medicine-requests',
    ['ADMIN', 'PHARMACIST'],
    'Medicine requests',
    'List requests with tab counts',
  ),
  medicineRequestCreate: r(
    'POST',
    '/medicine-requests',
    P,
    'Medicine requests',
    'Create a replenishment request',
  ),
  medicineRequestDetail: r(
    'GET',
    '/medicine-requests/:id',
    ['ADMIN', 'PHARMACIST'],
    'Medicine requests',
    'Items + history',
  ),
  medicineRequestTransition: r(
    'POST',
    '/medicine-requests/:id/transition',
    ['ADMIN', 'PHARMACIST'],
    'Medicine requests',
    'Advance status',
  ),
  medicineRequestRevert: r(
    'POST',
    '/medicine-requests/:id/revert',
    A,
    'Medicine requests',
    'Revert one step',
  ),
  // §7 Field operations
  attendanceToday: r('GET', '/attendance/today', C, 'Field ops', "Today's attendance log or null"),
  attendanceUpsert: r(
    'PUT',
    '/attendance/today',
    C,
    'Field ops',
    "Create or update today's attendance",
  ),
  activityList: r('GET', '/activities', ['ADMIN', 'COUNSELLOR'], 'Field ops', 'List activities'),
  activityCreate: r(
    'POST',
    '/activities',
    C,
    'Field ops',
    'Create an activity (draft or submitted)',
  ),
  activityDetail: r(
    'GET',
    '/activities/:id',
    ['ADMIN', 'COUNSELLOR'],
    'Field ops',
    'Activity detail (to edit a draft)',
  ),
  activityUpdate: r('PATCH', '/activities/:id', C, 'Field ops', 'Update own draft activity'),
  deviceReportLatest: r(
    'GET',
    '/device-reports/latest',
    C,
    'Field ops',
    'Latest device report or null',
  ),
  deviceReportUpsert: r(
    'PUT',
    '/device-reports/today',
    C,
    'Field ops',
    "Create or update today's device report",
  ),
  deviceReportMonthly: r(
    'GET',
    '/device-reports/monthly',
    C,
    'Field ops',
    'Device reports of a month + summary',
  ),
  pregnantList: r('GET', '/pregnant-women', A, 'Field ops', 'Pregnant women list (csv)'),
  // §8–9 Dashboard & home
  dashboardSummary: r('GET', '/dashboard/summary', A, 'Dashboard', 'KPI tiles and today snapshot'),
  dashboardChart: r('GET', '/dashboard/charts/:key', A, 'Dashboard', 'Chart data by key'),
  homeSummary: r(
    'GET',
    '/home/summary',
    ['COUNSELLOR', 'DOCTOR', 'PHARMACIST'],
    'Home',
    'Field-role home tiles',
  ),
  // §10 Uploads
  uploadCreate: r('POST', '/uploads', 'any', 'Uploads', 'Upload an image (multipart)'),
  fileGet: r('GET', '/files/:id', 'any', 'Uploads', 'Stream an uploaded file'),
} as const satisfies Record<string, RouteDef>;

export type ApiRouteId = keyof typeof API_ROUTES;

type ParamNames<P extends string> = P extends `${string}:${infer Name}/${infer Rest}`
  ? Name | ParamNames<`/${Rest}`>
  : P extends `${string}:${infer Name}`
    ? Name
    : never;

/** Path params required by a route, derived from its pattern (e.g. `/patients/:id` → `{ id }`). */
export type RouteParams<Id extends ApiRouteId> = Record<
  ParamNames<(typeof API_ROUTES)[Id]['path']>,
  string
>;

/** Builds a concrete path from a route id and its params (values are URL-encoded). */
export function apiPath<Id extends ApiRouteId>(
  id: Id,
  ...args: keyof RouteParams<Id> extends never ? [] : [RouteParams<Id>]
): string {
  const params = (args[0] ?? {}) as Record<string, string>;
  return API_ROUTES[id].path.replace(/:([A-Za-z]+)/g, (_m, name: string) => {
    const value = params[name];
    if (value === undefined) throw new Error(`Missing path param "${name}" for ${id}`);
    return encodeURIComponent(value);
  });
}

/** True when `role` may call the route (used by the mock router and contract tests). */
export function canAccess(route: RouteDef, role: Role | null): boolean {
  if (route.access === 'public') return true;
  if (role === null) return false;
  return route.access === 'any' || route.access.includes(role);
}
