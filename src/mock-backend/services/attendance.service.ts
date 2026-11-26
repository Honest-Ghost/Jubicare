/** Attendance (CO-07) and health-device reports (CO-10/CO-11). One row per counsellor per day. */
import { DEVICE_KEYS, DEVICE_STATUSES, type DeviceKey, type DeviceStatus } from '@contracts/enums';
import type {
  AttendanceLog,
  AttendanceUpsert,
  DeviceMonthly,
  DeviceReport,
  DeviceReportUpsert,
} from '@contracts/schemas/field-ops';
import type { JubicareDb } from '../db';
import type { AttendanceLogRow, DeviceReportRow } from '../db-types';
import { forbidden, must } from '../lib/errors';
import { toId, toStr } from '../lib/text';
import { inScope, requireStaff, type AuthContext } from './auth-context';
import { claimAttachments, photosOf } from './files';
import { Lookups } from './lookups';
import { totalRunKm } from './rules/attendance-rules';

async function toLogDto(db: JubicareDb, row: AttendanceLogRow): Promise<AttendanceLog> {
  const lk = await Lookups.load(db);
  return {
    id: toStr(row.id),
    logDate: row.logDate,
    doctorPresent: row.doctorPresent,
    pharmacistPresent: row.pharmacistPresent,
    driverPresent: row.driverPresent,
    districtId: toStr(row.districtId),
    districtName: lk.districtName(row.districtId),
    villageId: toStr(row.villageId),
    villageName: lk.villageName(row.villageId),
    totalCollection: row.totalCollection,
    mmuStartKm: row.mmuStartKm,
    mmuEndKm: row.mmuEndKm,
    totalRunKm: row.totalRunKm,
    photos: await photosOf(db, 'attendanceId', row.id),
  };
}

export async function todayLog(db: JubicareDb, auth: AuthContext): Promise<AttendanceLog | null> {
  const staff = requireStaff(auth);
  const row = await db.attendanceLogs
    .where('[counsellorId+logDate]')
    .equals([staff.id, auth.today])
    .first();
  return row ? toLogDto(db, row) : null;
}

/** RULE: Saving attendance upserts today's log (editing allowed today); total run is computed server-side. */
export async function upsertTodayLog(
  db: JubicareDb,
  auth: AuthContext,
  body: AttendanceUpsert,
): Promise<AttendanceLog> {
  const staff = requireStaff(auth);
  const village = must(await db.villages.get(toId(body.villageId)), 'Village');
  if (!inScope(auth, village.id)) throw forbidden('This village is outside your area.');
  const existing = await db.attendanceLogs
    .where('[counsellorId+logDate]')
    .equals([staff.id, auth.today])
    .first();
  const row = {
    partnerId: auth.partner.id,
    counsellorId: staff.id,
    logDate: auth.today,
    doctorPresent: body.doctorPresent,
    pharmacistPresent: body.pharmacistPresent,
    driverPresent: body.driverPresent,
    districtId: village.districtId,
    villageId: village.id,
    totalCollection: body.totalCollection,
    mmuStartKm: body.mmuStartKm,
    mmuEndKm: body.mmuEndKm,
    totalRunKm: totalRunKm(body.mmuStartKm, body.mmuEndKm),
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };
  const id = existing
    ? (await db.attendanceLogs.put({ ...row, id: existing.id }), existing.id)
    : await db.attendanceLogs.add(row);
  await claimAttachments(db, auth, body.photoIds, { attendanceId: id });
  return toLogDto(db, must(await db.attendanceLogs.get(id)));
}

const toDeviceDto = (r: DeviceReportRow): DeviceReport => ({
  id: toStr(r.id),
  reportDate: r.reportDate,
  bpMachine: r.bpMachine,
  sugarMachine: r.sugarMachine,
  hemoglobinMachine: r.hemoglobinMachine,
  weightMachine: r.weightMachine,
});

export async function latestDeviceReport(
  db: JubicareDb,
  auth: AuthContext,
): Promise<DeviceReport | null> {
  const staff = requireStaff(auth);
  const rows = await db.deviceReports.where('counsellorId').equals(staff.id).sortBy('reportDate');
  const last = rows[rows.length - 1];
  return last ? toDeviceDto(last) : null;
}

/** RULE: One device report per counsellor per day; resubmitting today overwrites it. */
export async function upsertDeviceReport(
  db: JubicareDb,
  auth: AuthContext,
  body: DeviceReportUpsert,
): Promise<DeviceReport> {
  const staff = requireStaff(auth);
  const existing = await db.deviceReports
    .where('[counsellorId+reportDate]')
    .equals([staff.id, auth.today])
    .first();
  const row = {
    partnerId: auth.partner.id,
    counsellorId: staff.id,
    reportDate: auth.today,
    ...body,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };
  const id = existing
    ? (await db.deviceReports.put({ ...row, id: existing.id }), existing.id)
    : await db.deviceReports.add(row);
  return toDeviceDto(must(await db.deviceReports.get(id)));
}

/** Rows of a month + counts per device per status (CO-11). */
export async function monthlyDeviceReport(
  db: JubicareDb,
  auth: AuthContext,
  month: string,
): Promise<DeviceMonthly> {
  const staff = requireStaff(auth);
  const rows = (await db.deviceReports.where('counsellorId').equals(staff.id).toArray())
    .filter((r) => r.reportDate.startsWith(month))
    .sort((a, b) => a.reportDate.localeCompare(b.reportDate));
  const zero = () =>
    Object.fromEntries(DEVICE_STATUSES.map((s) => [s, 0])) as Record<DeviceStatus, number>;
  const summary = Object.fromEntries(DEVICE_KEYS.map((k) => [k, zero()])) as Record<
    DeviceKey,
    Record<DeviceStatus, number>
  >;
  for (const r of rows) for (const k of DEVICE_KEYS) summary[k][r[k]] += 1;
  return { rows: rows.map(toDeviceDto), summary };
}
