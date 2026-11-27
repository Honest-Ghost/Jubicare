/** Case DTO mappers (CaseRow for lists, CaseDetail for DR-04/PH-03). */
import type { CaseDetail, CaseRow } from '@contracts/schemas/appointments';
import type { AppointmentRow, PatientRow } from '../db-types';
import { toStr, toStrOrNull } from '../lib/text';
import type { Lookups } from './lookups';
import { vitalsOf, type ClinicalJoins } from './queries';
import { effectiveAge } from './rules/age-rules';

export function toCaseRow(
  a: AppointmentRow,
  p: PatientRow,
  lk: Lookups,
  joins: ClinicalJoins,
  today: string,
): CaseRow {
  return {
    id: toStr(a.id),
    patientId: toStr(p.id),
    patientName: p.name,
    gender: p.gender,
    ageYears: effectiveAge(p, today),
    villageName: lk.villageName(a.villageId),
    districtName: lk.districtName(a.districtId),
    appointmentDate: a.appointmentDate,
    doctorName: lk.staffName(a.doctorId),
    caseStatus: a.caseStatus,
    deliveryStatus: a.deliveryStatus,
    bpLow: a.bpLow,
    bpHigh: a.bpHigh,
    prescriptionCount: joins.prescription.get(a.id)?.length ?? 0,
  };
}

function casePatient(p: PatientRow, lk: Lookups, today: string): CaseDetail['patient'] {
  return {
    id: toStr(p.id),
    name: p.name,
    uniqueCode: p.uniqueCode,
    gender: p.gender,
    ageYears: effectiveAge(p, today),
    contactNo: p.contactNo,
    heightCm: p.heightCm,
    weightKg: p.weightKg,
    bloodGroup: p.bloodGroup,
    pinCode: p.pinCode,
    address: p.address,
    stateName: lk.stateName(p.stateId),
    districtName: lk.districtName(p.districtId),
    blockName: lk.blockName(p.blockId),
    villageName: lk.villageName(p.villageId),
  };
}

export function toCaseDetail(
  a: AppointmentRow,
  p: PatientRow,
  lk: Lookups,
  joins: ClinicalJoins,
  today: string,
): CaseDetail {
  const opt = (ids: number[] | undefined, name: (n: number) => string) =>
    (ids ?? []).map((n) => ({ id: toStr(n), name: name(n) }));
  return {
    id: toStr(a.id),
    appointmentDate: a.appointmentDate,
    caseStatus: a.caseStatus,
    attendedAt: a.attendedAt,
    deliveryStatus: a.deliveryStatus,
    deliveredAt: a.deliveredAt,
    patient: casePatient(p, lk, today),
    counsellorName: lk.staffName(a.counsellorId) ?? '',
    doctorId: toStrOrNull(a.doctorId),
    doctorName: lk.staffName(a.doctorId),
    pharmacistName: lk.staffName(a.pharmacistId),
    vitals: vitalsOf(a),
    symptoms: opt(joins.symptomIds.get(a.id), lk.symptomName),
    diseases: opt(joins.diseaseIds.get(a.id), lk.diseaseName),
    prescription: (joins.prescription.get(a.id) ?? []).map((rx) => ({
      medicineId: toStr(rx.medicineId),
      medicineName: lk.medicineName(rx.medicineId),
      quantity: rx.quantity,
    })),
    doctorRemarks: a.doctorRemarks,
    patientRemarks: a.patientRemarks,
    feeType: a.feeType,
    paidAmount: a.paidAmount,
    takingMedication: a.takingMedication,
    sendPrescription: a.sendPrescription,
  };
}
