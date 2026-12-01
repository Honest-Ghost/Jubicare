/** Field ops, dashboard, home and upload handlers (04 §7–10). */
import { toId } from '../lib/text';
import * as activities from '../services/activity.service';
import * as attendance from '../services/attendance.service';
import * as checkins from '../services/checkin.service';
import { dashboardChart } from '../services/dashboard-charts.service';
import { dashboardSummary } from '../services/dashboard.service';
import { homeSummary } from '../services/home.service';
import { listPregnant } from '../services/pregnant.service';
import { readFile, saveUpload } from '../services/upload.service';
import { ACTIVITY_COLUMNS, PREGNANT_COLUMNS } from './csv-columns';
import { listResult } from './list-result';
import { file, json, type HandlerMap } from './types';

export const operationsHandlers: HandlerMap = {
  attendanceToday: async ({ db, auth }) => json(await attendance.todayLog(db, auth)),
  attendanceUpsert: async ({ db, auth, body }) =>
    json(await attendance.upsertTodayLog(db, auth, body)),
  checkInList: async ({ db, auth, query }) => {
    const { rows, meta } = await checkins.listCheckIns(db, auth);
    return listResult(rows, query, undefined, meta);
  },
  checkInCreate: async ({ db, auth, body }) => json(await checkins.checkIn(db, auth, body)),
  activityList: async ({ db, auth, query }) => {
    const csv =
      auth.user.role === 'ADMIN'
        ? { entity: 'camp-activities', columns: ACTIVITY_COLUMNS }
        : undefined;
    return listResult(await activities.listActivities(db, auth, query), query, csv);
  },
  activityCreate: async ({ db, auth, body }) =>
    json(await activities.createActivity(db, auth, body)),
  activityDetail: async ({ db, auth, params }) =>
    json(await activities.activityDetail(db, auth, toId(params.id))),
  activityUpdate: async ({ db, auth, params, body }) =>
    json(await activities.updateActivity(db, auth, toId(params.id), body)),
  deviceReportLatest: async ({ db, auth }) => json(await attendance.latestDeviceReport(db, auth)),
  deviceReportUpsert: async ({ db, auth, body }) =>
    json(await attendance.upsertDeviceReport(db, auth, body)),
  deviceReportMonthly: async ({ db, auth, query }) =>
    json(await attendance.monthlyDeviceReport(db, auth, query.month)),
  pregnantList: async ({ db, auth, query }) =>
    listResult(await listPregnant(db, auth, query), query, {
      entity: 'pregnant-women',
      columns: PREGNANT_COLUMNS,
    }),
  dashboardSummary: async ({ db, auth, query }) => json(await dashboardSummary(db, auth, query)),
  dashboardChart: async ({ db, auth, params, query }) =>
    json(await dashboardChart(db, auth, params.key, query)),
  homeSummary: async ({ db, auth }) => json(await homeSummary(db, auth)),
  uploadCreate: async ({ db, auth, body, rawBody }) =>
    json(
      await saveUpload(
        db,
        auth,
        body.kind,
        rawBody instanceof FormData ? rawBody.get('file') : null,
      ),
    ),
  fileGet: async ({ db, auth, params }) => file(await readFile(db, auth, toId(params.id))),
};
