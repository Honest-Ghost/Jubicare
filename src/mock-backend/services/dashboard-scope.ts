/** Filtered datasets for the admin dashboard (geography + date range, 04 §8). */
import type { DashboardQuery } from '@contracts/schemas/insights';
import type { JubicareDb } from '../db';
import type { AppointmentRow, PatientRow, PregnantRecordRow } from '../db-types';
import { isWithin } from '../lib/dates';
import { toId } from '../lib/text';
import type { AuthContext } from './auth-context';

interface GeoRow {
  stateId: number;
  districtId: number;
  blockId?: number | null;
}

export const inGeo =
  (q: DashboardQuery) =>
  (r: GeoRow): boolean =>
    (!q.stateId || r.stateId === toId(q.stateId)) &&
    (!q.districtId || r.districtId === toId(q.districtId)) &&
    (!q.blockId || r.blockId === toId(q.blockId));

export async function scopedAppointments(
  db: JubicareDb,
  auth: AuthContext,
  q: DashboardQuery,
): Promise<AppointmentRow[]> {
  const rows = await db.appointments.where('partnerId').equals(auth.partner.id).toArray();
  return rows.filter((a) => inGeo(q)(a) && isWithin(a.appointmentDate, q.fromDate, q.toDate));
}

export async function patientsOf(
  db: JubicareDb,
  ids: readonly number[],
): Promise<Map<number, PatientRow>> {
  const rows = await db.patients.bulkGet([...new Set(ids)]);
  return new Map(rows.filter((p): p is PatientRow => !!p).map((p) => [p.id, p]));
}

/** RULE: Pregnant Women counts active records registered in the date range, in the filtered geography. */
export async function pregnantInScope(
  db: JubicareDb,
  auth: AuthContext,
  q: DashboardQuery,
): Promise<PregnantRecordRow[]> {
  const records = (
    await db.pregnantRecords.where('partnerId').equals(auth.partner.id).toArray()
  ).filter((r) => r.isActive && isWithin(r.createdAt.slice(0, 10), q.fromDate, q.toDate));
  const patients = await patientsOf(
    db,
    records.map((r) => r.patientId),
  );
  return records.filter((r) => {
    const p = patients.get(r.patientId);
    return !!p && inGeo(q)(p);
  });
}
