/**
 * Mock database `jubicare-mock` (IndexedDB via Dexie). One table per table in
 * docs/03_DATA_MODEL.md plus three mock-only tables. Indexes mirror the MySQL keys so list
 * handlers use indexed queries instead of full scans (02 §11).
 */
import Dexie, { type EntityTable, type Table } from 'dexie';
import type * as R from './db-types';

export const MOCK_DB_NAME = 'jubicare-mock';

/** Dexie store definitions (primary key first, then indexes). */
const SCHEMA_V1: Record<string, string> = {
  partners: '++id',
  sponsors: '++id, partnerId',
  users: '++id, &[partnerId+username], role',
  refreshTokens: '++id, &tokenHash, userId',
  captchas: 'id, expiresAt',
  states: '++id, &name',
  districts: '++id, stateId, &[stateId+name]',
  blocks: '++id, stateId, districtId, &[districtId+name]',
  villages: '++id, stateId, districtId, blockId, &[blockId+name]',
  diseases: '++id, &name',
  symptoms: '++id, &name',
  medicines: '++id, &name',
  attachments: '++id, partnerId, activityId, attendanceId',
  staffProfiles: '++id, &userId, partnerId, role, [partnerId+role+status], districtId, blockId',
  staffBlockAccess: '[staffId+blockId], staffId',
  staffVillageAccess: '[staffId+villageId], staffId',
  families: '++id, &[partnerId+codeRoot], [partnerId+villageId], villageId, registeredBy',
  patients:
    '++id, partnerId, familyId, &uniqueCode, villageId, districtId, contactNo, registeredBy',
  appointments:
    '++id, partnerId, patientId, villageId, districtId, appointmentDate, counsellorId, doctorId, ' +
    '[doctorId+caseStatus], deliveryStatus, [villageId+deliveryStatus], [patientId+appointmentDate]',
  appointmentSymptoms: '[appointmentId+symptomId], appointmentId',
  appointmentDiseases: '[appointmentId+diseaseId], appointmentId, diseaseId',
  prescriptionItems: '++id, appointmentId, &[appointmentId+medicineId]',
  pregnantRecords: '++id, &patientId, partnerId',
  pregnantCalls: '++id, recordId',
  activities: '++id, partnerId, [createdBy+status], createdBy, activityDate, status',
  attendanceLogs: '++id, &[counsellorId+logDate], counsellorId',
  deviceReports: '++id, &[counsellorId+reportDate], counsellorId',
  medicineStock: '++id, &[pharmacistId+medicineId], pharmacistId',
  medicineRequests: '++id, partnerId, status, requestedBy, &code',
  medicineRequestItems: '++id, requestId',
  medicineRequestHistory: '++id, requestId',
  accessTokens: 'token, userId, expiresAt',
  loginAttempts: '++id, key, at',
  meta: 'key',
};

export class JubicareDb extends Dexie {
  partners!: EntityTable<R.PartnerRow, 'id'>;
  sponsors!: EntityTable<R.SponsorRow, 'id'>;
  users!: EntityTable<R.UserRow, 'id'>;
  refreshTokens!: EntityTable<R.RefreshTokenRow, 'id'>;
  captchas!: Table<R.CaptchaRow, string>;
  states!: EntityTable<R.StateRow, 'id'>;
  districts!: EntityTable<R.DistrictRow, 'id'>;
  blocks!: EntityTable<R.BlockRow, 'id'>;
  villages!: EntityTable<R.VillageRow, 'id'>;
  diseases!: EntityTable<R.NamedRow, 'id'>;
  symptoms!: EntityTable<R.NamedRow, 'id'>;
  medicines!: EntityTable<R.NamedRow, 'id'>;
  attachments!: EntityTable<R.AttachmentRow, 'id'>;
  staffProfiles!: EntityTable<R.StaffProfileRow, 'id'>;
  staffBlockAccess!: Table<R.StaffBlockAccessRow, [number, number]>;
  staffVillageAccess!: Table<R.StaffVillageAccessRow, [number, number]>;
  families!: EntityTable<R.FamilyRow, 'id'>;
  patients!: EntityTable<R.PatientRow, 'id'>;
  appointments!: EntityTable<R.AppointmentRow, 'id'>;
  appointmentSymptoms!: Table<R.AppointmentSymptomRow, [number, number]>;
  appointmentDiseases!: Table<R.AppointmentDiseaseRow, [number, number]>;
  prescriptionItems!: EntityTable<R.PrescriptionItemRow, 'id'>;
  pregnantRecords!: EntityTable<R.PregnantRecordRow, 'id'>;
  pregnantCalls!: EntityTable<R.PregnantCallRow, 'id'>;
  activities!: EntityTable<R.ActivityRow, 'id'>;
  attendanceLogs!: EntityTable<R.AttendanceLogRow, 'id'>;
  deviceReports!: EntityTable<R.DeviceReportRow, 'id'>;
  medicineStock!: EntityTable<R.MedicineStockRow, 'id'>;
  medicineRequests!: EntityTable<R.MedicineRequestRow, 'id'>;
  medicineRequestItems!: EntityTable<R.MedicineRequestItemRow, 'id'>;
  medicineRequestHistory!: EntityTable<R.MedicineRequestHistoryRow, 'id'>;
  accessTokens!: Table<R.AccessTokenRow, string>;
  loginAttempts!: EntityTable<R.LoginAttemptRow, 'id'>;
  meta!: Table<R.MetaRow, string>;
  staffCheckins!: EntityTable<R.StaffCheckinRow, 'id'>;

  constructor(name = MOCK_DB_NAME) {
    super(name);
    this.version(1).stores(SCHEMA_V1);
    // v2 — old-app parity: self check-ins (runtime data, not part of the seed/handoff export).
    this.version(2).stores({ staffCheckins: '++id, &[userId+checkDate], userId' });
  }
}

/** All tables in FK-safe insert order (03 §4) — used by seeding and the handoff export. */
export const TABLE_ORDER = [
  'partners',
  'sponsors',
  'states',
  'districts',
  'blocks',
  'villages',
  'diseases',
  'symptoms',
  'medicines',
  'users',
  'attachments',
  'staffProfiles',
  'staffBlockAccess',
  'staffVillageAccess',
  'families',
  'patients',
  'appointments',
  'appointmentSymptoms',
  'appointmentDiseases',
  'prescriptionItems',
  'pregnantRecords',
  'pregnantCalls',
  'activities',
  'attendanceLogs',
  'deviceReports',
  'medicineStock',
  'medicineRequests',
  'medicineRequestItems',
  'medicineRequestHistory',
] as const satisfies readonly (keyof JubicareDb)[];
export type SeedTable = (typeof TABLE_ORDER)[number];
