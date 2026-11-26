/** Field-role home tiles (04 §9). Counts reuse the case/dispensing rules so screens agree. */
import type { HomeSummary } from '@contracts/schemas/insights';
import type { JubicareDb } from '../db';
import { requireStaff, type AuthContext } from './auth-context';
import { caseSummary } from './case.service';
import { dispensingSummary } from './dispensing.service';
import { appointmentsInScope } from './queries';
import { attendanceState } from './rules/attendance-rules';

export async function homeSummary(db: JubicareDb, auth: AuthContext): Promise<HomeSummary> {
  const staff = requireStaff(auth);
  if (staff.role === 'DOCTOR') {
    const s = await caseSummary(db, auth);
    return s.role === 'DOCTOR'
      ? { role: 'DOCTOR', pendingPatients: s.pending, attendedCases: s.attended }
      : { role: 'DOCTOR', pendingPatients: 0, attendedCases: 0 };
  }
  const delivery = await dispensingSummary(db, auth);
  if (staff.role === 'PHARMACIST')
    return { role: 'PHARMACIST', pendingDelivery: delivery.pending, delivered: delivery.delivered };
  const [appts, cases, todayLog] = await Promise.all([
    appointmentsInScope(db, auth),
    caseSummary(db, auth),
    db.attendanceLogs.where('[counsellorId+logDate]').equals([staff.id, auth.today]).first(),
  ]);
  return {
    role: 'COUNSELLOR',
    appointments: appts.length,
    doctorToAddress: cases.role === 'COUNSELLOR' ? cases.totalAssigned : 0,
    medicineToBeDelivered: delivery.pending,
    attendance: attendanceState(!!todayLog),
  };
}
