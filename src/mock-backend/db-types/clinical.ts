/** Families, patients, appointments/cases and maternal-health rows (03 §1). */
import type {
  CallOutcome,
  CaseStatus,
  Category,
  DeliveryStatus,
  FeeType,
  Gender,
  Trimester,
} from '@contracts/enums';

export interface FamilyRow {
  id: number;
  partnerId: number;
  codeRoot: string;
  headName: string;
  totalMembers: number;
  employment: string;
  income: string;
  contactNo: string;
  villageId: number;
  blockId: number;
  districtId: number;
  stateId: number;
  registeredBy: number;
  createdAt: string;
}

export interface PatientRow {
  id: number;
  partnerId: number;
  familyId: number | null;
  memberNo: number | null;
  uniqueCode: string | null;
  name: string;
  gender: Gender;
  ageYears: number | null;
  ageMonths: number | null;
  dob: string | null;
  contactNo: string | null;
  bloodGroup: string | null;
  heightCm: number | null;
  weightKg: number | null;
  category: Category | null;
  isPwd: boolean | null;
  pinCode: string | null;
  address: string | null;
  nationalIdEnc: string | null;
  nationalIdLast4: string | null;
  villageId: number;
  blockId: number;
  districtId: number;
  stateId: number;
  registeredBy: number;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentRow {
  id: number;
  partnerId: number;
  patientId: number;
  villageId: number;
  blockId: number;
  districtId: number;
  stateId: number;
  appointmentDate: string;
  counsellorId: number;
  doctorId: number | null;
  pharmacistId: number | null;
  bpLow: number | null;
  bpHigh: number | null;
  sugarMgdl: number | null;
  temperatureF: number | null;
  spo2: number | null;
  pulseBpm: number | null;
  hemoglobin: number | null;
  sendPrescription: boolean;
  takingMedication: boolean | null;
  feeType: FeeType;
  paidAmount: number | null;
  previousPrescriptionId: number | null;
  patientRemarks: string | null;
  caseStatus: CaseStatus;
  attendedAt: string | null;
  doctorRemarks: string | null;
  deliveryStatus: DeliveryStatus;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentSymptomRow {
  appointmentId: number;
  symptomId: number;
}

export interface AppointmentDiseaseRow {
  appointmentId: number;
  diseaseId: number;
}

export interface PrescriptionItemRow {
  id: number;
  appointmentId: number;
  medicineId: number;
  quantity: number;
}

export interface PregnantRecordRow {
  id: number;
  partnerId: number;
  patientId: number;
  trimester: Trimester;
  lmpDate: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface PregnantCallRow {
  id: number;
  recordId: number;
  calledBy: number | null;
  calledAt: string;
  outcome: CallOutcome;
}
