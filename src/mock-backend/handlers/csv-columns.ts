/** CSV column specs per export (headers match the on-screen columns). */
import type { ActivityRow, PregnantRow } from '@contracts/schemas/field-ops';
import type { PatientReportRow, PatientRow } from '@contracts/schemas/patients';
import type { StaffRow } from '@contracts/schemas/staff';
import type { MedicineRequestRow } from '@contracts/schemas/supply';
import {
  GENDER_LABELS,
  MEDICINE_REQUEST_STATUS_LABELS,
  STAFF_STATUS_LABELS,
  ACTIVITY_TYPE_LABELS,
} from '@contracts/options';
import type { CsvColumn } from '../lib/csv';

const list = (v: string[]) => v.join('; ');
const address = (r: {
  villageName: string;
  blockName: string;
  districtName: string;
  stateName: string;
}) => [r.villageName, r.blockName, r.districtName, r.stateName].join(', ');

export const PATIENT_COLUMNS: readonly CsvColumn<PatientRow>[] = [
  { header: 'Patient ID', value: (r) => r.displayId },
  { header: 'Unique Code', value: (r) => r.uniqueCode },
  { header: 'Name', value: (r) => r.name },
  { header: 'Age', value: (r) => r.ageYears },
  { header: 'Sex', value: (r) => GENDER_LABELS[r.gender] },
  { header: 'Appointment Date', value: (r) => r.latestAppointmentDate },
  { header: 'Address', value: address },
  { header: 'Symptoms', value: (r) => list(r.symptoms) },
  { header: 'Disease', value: (r) => list(r.diseases) },
  { header: 'Medicine', value: (r) => list(r.medicines) },
  { header: 'Contact No.', value: (r) => r.contactNo },
  { header: 'Added By', value: (r) => r.addedBy },
];

export const PATIENT_REPORT_COLUMNS: readonly CsvColumn<PatientReportRow>[] = [
  ...(PATIENT_COLUMNS as readonly CsvColumn<PatientReportRow>[]),
  { header: 'Aadhaar No.', value: (r) => r.nationalId },
];

export const STAFF_COLUMNS: readonly CsvColumn<StaffRow>[] = [
  { header: 'Registration No.', value: (r) => r.registrationNo },
  { header: 'Name', value: (r) => r.fullName },
  { header: 'Contact No.', value: (r) => r.contactNo },
  { header: 'Address', value: (r) => r.address },
  { header: 'State', value: (r) => r.stateName },
  { header: 'District', value: (r) => r.districtName },
  { header: 'Status', value: (r) => STAFF_STATUS_LABELS[r.status] },
  { header: 'No. of Patient', value: (r) => r.patientCount },
];

export const ACTIVITY_COLUMNS: readonly CsvColumn<ActivityRow>[] = [
  { header: 'Activity Type', value: (r) => ACTIVITY_TYPE_LABELS[r.type] },
  { header: 'Name', value: (r) => r.createdByName },
  { header: 'Activity Date', value: (r) => r.activityDate },
  { header: 'Agenda of training', value: (r) => r.topic },
  { header: 'Location', value: (r) => [r.villageName, r.districtName, r.stateName].join(', ') },
  { header: 'Total Male', value: (r) => r.totalMale },
  { header: 'Total Female', value: (r) => r.totalFemale },
];

export const PREGNANT_COLUMNS: readonly CsvColumn<PregnantRow>[] = [
  { header: 'Patient ID', value: (r) => r.displayId },
  { header: 'Name', value: (r) => r.name },
  { header: 'Appointment Date', value: (r) => r.appointmentDate },
  { header: 'Address', value: (r) => r.address },
  { header: 'Symptoms', value: (r) => list(r.symptoms) },
  { header: 'Disease', value: (r) => list(r.diseases) },
  { header: 'Medicine', value: (r) => list(r.medicines) },
  { header: 'Contact No.', value: (r) => r.contactNo },
  { header: 'Added By', value: (r) => r.addedBy },
];

export const MEDICINE_REQUEST_COLUMNS: readonly CsvColumn<MedicineRequestRow>[] = [
  { header: 'User Name', value: (r) => r.requestedByName },
  { header: 'Unique Code', value: (r) => r.code },
  { header: 'State', value: (r) => r.stateName },
  { header: 'District', value: (r) => r.districtName },
  { header: 'Date', value: (r) => r.requestedAt.slice(0, 10) },
  { header: 'Status', value: (r) => MEDICINE_REQUEST_STATUS_LABELS[r.status] },
];
