/** Admin dashboard KPI tiles and today's snapshot (04 §8, AD-01). */
import type { DashboardQuery, DashboardSummary } from '@contracts/schemas/insights';
import type { JubicareDb } from '../db';
import type { AppointmentRow } from '../db-types';
import { isWithin } from '../lib/dates';
import { toId } from '../lib/text';
import type { AuthContext } from './auth-context';
import { inGeo, pregnantInScope, scopedAppointments } from './dashboard-scope';
import { Lookups } from './lookups';

/** RULE: Today's snapshot — distinct villages, distinct doctors and appointments dated today. */
function snapshot(today: AppointmentRow[]): DashboardSummary['snapshot'] {
  return {
    locations: new Set(today.map((a) => a.villageId)).size,
    doctors: new Set(today.flatMap((a) => (a.doctorId ? [a.doctorId] : []))).size,
    patients: today.length,
    lastUpdated: new Date().toISOString(),
  };
}

async function submittedActivities(
  db: JubicareDb,
  auth: AuthContext,
  q: DashboardQuery,
): Promise<number> {
  const rows = await db.activities.where('status').equals('SUBMITTED').toArray();
  return rows.filter(
    (a) =>
      a.partnerId === auth.partner.id &&
      inGeo(q)(a) &&
      isWithin(a.activityDate, q.fromDate, q.toDate),
  ).length;
}

/** RULE: MMU = active counsellors in the filtered geography [A-03]; Appointments, Camp Activity and Pregnant Women respect the date range. */
export async function dashboardSummary(
  db: JubicareDb,
  auth: AuthContext,
  q: DashboardQuery,
): Promise<DashboardSummary> {
  const lk = await Lookups.load(db);
  const staff = [...lk.staff.values()].filter(
    (s) => s.partnerId === auth.partner.id && s.status === 'ACTIVE' && inGeo(q)(s),
  );
  const [appts, today, campActivities, pregnant] = await Promise.all([
    scopedAppointments(db, auth, q),
    scopedAppointments(db, auth, { ...q, fromDate: auth.today, toDate: auth.today }),
    submittedActivities(db, auth, q),
    pregnantInScope(db, auth, q),
  ]);
  const districts = [...lk.districts.values()].filter(
    (d) =>
      (!q.stateId || d.stateId === toId(q.stateId)) &&
      (!q.districtId || d.id === toId(q.districtId)),
  );
  return {
    states: q.stateId ? 1 : lk.states.size,
    districts: districts.length,
    mmu: staff.filter((s) => s.role === 'COUNSELLOR').length,
    doctors: staff.filter((s) => s.role === 'DOCTOR').length,
    appointments: appts.length,
    campActivities,
    pregnantWomen: pregnant.length,
    snapshot: snapshot(today),
  };
}
