/** Field operations, medicine supply and mock-only rows (03 §1). */
import type { ActivityStatus, DeviceStatus, MedicineRequestStatus } from '@contracts/enums';

export interface ActivityRow {
  id: number;
  partnerId: number;
  createdBy: number;
  type: string;
  topic: string;
  activityDate: string;
  villageId: number;
  districtId: number;
  stateId: number;
  totalMale: number;
  totalFemale: number;
  status: ActivityStatus;
  createdAt: string;
}

export interface AttendanceLogRow {
  id: number;
  partnerId: number;
  counsellorId: number;
  logDate: string;
  doctorPresent: boolean;
  pharmacistPresent: boolean;
  driverPresent: boolean;
  districtId: number;
  villageId: number;
  totalCollection: number;
  mmuStartKm: number;
  mmuEndKm: number;
  totalRunKm: number;
  createdAt: string;
}

export interface DeviceReportRow {
  id: number;
  partnerId: number;
  counsellorId: number;
  reportDate: string;
  bpMachine: DeviceStatus;
  sugarMachine: DeviceStatus;
  hemoglobinMachine: DeviceStatus;
  weightMachine: DeviceStatus;
  createdAt: string;
}

export interface MedicineStockRow {
  id: number;
  pharmacistId: number;
  medicineId: number;
  quantity: number;
  updatedAt: string;
}

export interface MedicineRequestRow {
  id: number;
  partnerId: number;
  code: string;
  requestedBy: number;
  stateId: number;
  districtId: number;
  status: MedicineRequestStatus;
  requestedAt: string;
  dispatchedAt: string | null;
  deliveredAt: string | null;
}

export interface MedicineRequestItemRow {
  id: number;
  requestId: number;
  medicineId: number;
  quantity: number;
}

export interface MedicineRequestHistoryRow {
  id: number;
  requestId: number;
  fromStatus: MedicineRequestStatus | null;
  toStatus: MedicineRequestStatus;
  changedBy: number;
  changedAt: string;
}

/** Mock-only: opaque access tokens (the real API issues short-lived signed tokens). */
export interface AccessTokenRow {
  token: string;
  userId: number;
  expiresAt: string;
}
/** Mock-only: login attempts for rate limiting (real API: per IP + username). */
export interface LoginAttemptRow {
  id: number;
  key: string;
  at: string;
  success: boolean;
}
/** Mock-only: key/value metadata (seed version, seeded date). */
export interface MetaRow {
  key: string;
  value: string;
}
