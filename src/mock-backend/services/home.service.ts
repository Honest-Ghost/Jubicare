/**
 * Field-role home tiles (04 §9). Counts reuse the case/dispensing rules so screens agree. The
 * today / past-7-days counters (old-app parity) use IST days; "past 7 days" includes today.
 */
import type { HomeSummary } from '@contracts/schemas/insights';
import type { JubicareDb } from '../db';
import type { AppointmentRow } from '../db-types';
import { addDays, isoDateInIst } from '../lib/dates';
import { requireStaff, type AuthContext } from './auth-context';
import { caseSummary } from './case.service';
import { deliveredCounts, dispensingSummary } from './dispensing.service';
import { appointmentsInScope } from './queries';
import { attendanceState } from './rules/attendance-rules';

/** IST calendar day of a case's completion, or null if not attended. */
const attendedDay = (a: AppointmentRow): string | null =>
  a.caseStatus === 'ATTENDED' && a.attendedAt ? isoDateInIst(new Date(a.attendedAt)) : null;

async function doctorSummary(db: JubicareDb, auth: AuthContext): Promise<HomeSummary> {
  const s = await caseSummary(db, auth);
  const days = (await appointmentsInScope(db, auth)).map(attendedDay).filter(Boolean);
  const weekFrom = addDays(auth.today, -6);
  return {
    role: 'DOCTOR',
    pendingPatients: s.role === 'DOCTOR' ? s.pending : 0,
    attendedCases: s.role === 'DOCTOR' ? s.attended : 0,
    completedToday: days.filter((d) => d === auth.today).length,
    completedPast7Days: days.filter((d) => (d as string) >= weekFrom).length,
  };
}

async function counsellorSummary(
  db: JubicareDb,
  auth: AuthContext,
  staffId: number,
  medicinePending: number,
): Promise<HomeSummary> {
  const [appts, cases, todayLog] = await Promise.all([
    appointmentsInScope(db, auth),
    caseSummary(db, auth),
    db.attendanceLogs.where('[counsellorId+logDate]').equals([staffId, auth.today]).first(),
  ]);
  const weekFrom = addDays(auth.today, -6);
  return {
    role: 'COUNSELLOR',
    appointments: appts.length,
    doctorToAddress: cases.role === 'COUNSELLOR' ? cases.totalAssigned : 0,
    medicineToBeDelivered: medicinePending,
    attendance: attendanceState(!!todayLog),
    registeredToday: appts.filter((a) => a.appointmentDate === auth.today).length,
    completedToday: appts.filter((a) => attendedDay(a) === auth.today).length,
    registeredPast7Days: appts.filter(
      (a) => a.appointmentDate >= weekFrom && a.appointmentDate <= auth.today,
    ).length,
  };
}

export async function homeSummary(db: JubicareDb, auth: AuthContext): Promise<HomeSummary> {
  const staff = requireStaff(auth);
  if (staff.role === 'DOCTOR') return doctorSummary(db, auth);
  const delivery = await dispensingSummary(db, auth);
  if (staff.role !== 'PHARMACIST') return counsellorSummary(db, auth, staff.id, delivery.pending);
  const recent = await deliveredCounts(db, auth);
  return {
    role: 'PHARMACIST',
    pendingDelivery: delivery.pending,
    delivered: delivery.delivered,
    dispensedToday: recent.today,
    dispensedPast7Days: recent.past7Days,
  };
}
