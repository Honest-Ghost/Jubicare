/** Row builders for bookings (keeps service functions short; geography always from the village/patient). */
import type { AppointmentCreate, NewPatientInput } from '@contracts/schemas/appointments';
import type { AppointmentRow, PatientRow, VillageRow } from '../db-types';
import { toId } from '../lib/text';
import { geoOf } from './geo';
import { vitalsPatch } from './queries';

type NewRowOf<T extends { id: number }> = Omit<T, 'id'>;

export function newPatientRow(
  partnerId: number,
  p: NewPatientInput,
  village: VillageRow,
  code: string | null,
  familyId: number | null,
  registeredBy: number,
  nationalIdEnc: string | null = null,
): NewRowOf<PatientRow> {
  const now = new Date().toISOString();
  return {
    partnerId,
    familyId,
    memberNo: code ? (p.memberNo ?? null) : null,
    uniqueCode: code,
    name: p.name,
    gender: p.gender,
    ageYears: p.dob ? null : (p.ageYears ?? null),
    ageMonths: p.dob ? null : (p.ageMonths ?? null),
    dob: p.dob ?? null,
    contactNo: p.contactNo ?? null,
    bloodGroup: p.bloodGroup ?? null,
    heightCm: p.heightCm ?? null,
    weightKg: p.weightKg ?? null,
    category: p.category ?? null,
    isPwd: p.isPwd ?? null,
    pinCode: p.pinCode ?? null,
    address: p.address?.trim() || null,
    nationalIdEnc,
    nationalIdLast4: p.nationalId ? p.nationalId.slice(-4) : null,
    ...geoOf(village, true),
    registeredBy,
    createdAt: now,
    updatedAt: now,
  };
}

const EMPTY_VITALS = {
  bpLow: null,
  bpHigh: null,
  sugarMgdl: null,
  temperatureF: null,
  spo2: null,
  pulseBpm: null,
  hemoglobin: null,
};

/** RULE: a new appointment starts PENDING with delivery NONE; paid amount only kept when PAID. */
export function newAppointmentRow(
  partnerId: number,
  body: AppointmentCreate,
  patient: PatientRow,
  counsellorId: number,
): NewRowOf<AppointmentRow> {
  const now = new Date().toISOString();
  return {
    partnerId,
    patientId: patient.id,
    ...geoOf(patient),
    appointmentDate: body.appointmentDate,
    counsellorId,
    doctorId: body.doctorId ? toId(body.doctorId) : null,
    pharmacistId: null,
    ...EMPTY_VITALS,
    ...vitalsPatch(body.vitals),
    sendPrescription: body.sendPrescription ?? false,
    takingMedication: body.takingMedication ?? null,
    feeType: body.feeType,
    paidAmount: body.feeType === 'PAID' ? (body.paidAmount ?? null) : null,
    previousPrescriptionId: body.previousPrescriptionId ? toId(body.previousPrescriptionId) : null,
    patientRemarks: body.patientRemarks ?? null,
    caseStatus: 'PENDING',
    attendedAt: null,
    doctorRemarks: null,
    deliveryStatus: 'NONE',
    deliveredAt: null,
    createdAt: now,
    updatedAt: now,
  };
}
