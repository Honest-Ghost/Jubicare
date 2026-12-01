/** §7 Field operations part of the endpoint table (split out to keep files short). */
import { A, C, FIELD, r } from './route-def';
import type { RouteDef } from './routes';

export const FIELD_OPERATIONS = {
  // §7 Field operations
  attendanceToday: r('GET', '/attendance/today', C, 'Field ops', "Today's attendance log or null"),
  attendanceUpsert: r(
    'PUT',
    '/attendance/today',
    C,
    'Field ops',
    "Create or update today's attendance",
  ),
  checkInList: r(
    'GET',
    '/checkins',
    FIELD,
    'Field ops',
    'Own check-in history (meta.checkedInToday)',
  ),
  checkInCreate: r(
    'POST',
    '/checkins',
    FIELD,
    'Field ops',
    "Mark today's check-in with a selfie (+ optional GPS)",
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
} as const satisfies Record<string, RouteDef>;
