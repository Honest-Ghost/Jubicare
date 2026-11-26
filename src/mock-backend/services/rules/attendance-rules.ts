/** Attendance rules (01 CO-07, 03 §2). */
import type { AttendanceState } from '@contracts/enums';

/** RULE: Total run (km) = MMU ending km − MMU starting km, computed server-side. */
export function totalRunKm(startKm: number, endKm: number): number {
  return Math.round((endKm - startKm) * 10) / 10;
}

/** RULE: Pending Attendance = PENDING when the counsellor has no log for today (Asia/Kolkata), else DONE. */
export function attendanceState(hasLogToday: boolean): AttendanceState {
  return hasLogToday ? 'DONE' : 'PENDING';
}
