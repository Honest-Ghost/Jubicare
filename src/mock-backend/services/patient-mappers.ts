/** Patient DTO builders shared by every patient-shaped list and detail (DRY: one "latest case" join). */
import type { IdName } from '@contracts/schemas/common';
import type {
  LatestCase,
  MedicineLine,
  PatientDetail,
  PatientRow as PatientRowDto,
} from '@contracts/schemas/patients';
import type { JubicareDb } from '../db';
import type { AppointmentRow, PatientRow } from '../db-types';
import { toStr } from '../lib/text';
import type { AuthContext } from './auth-context';
import { Lookups } from './lookups';
import { latestByPatient, loadClinicalJoins, vitalsOf, type ClinicalJoins } from './queries';
import { patientDisplayId } from './rules/codes';
import { effectiveAge } from './rules/age-rules';

export interface PatientRowContext {
  readonly lk: Lookups;
  readonly latest: Map<number, AppointmentRow>;
  readonly joins: ClinicalJoins;
  readonly partnerShortName: string;
  readonly today: string;
}

/** Loads lookups, latest appointment per patient and its clinical joins in three passes. */
export async function loadPatientRowContext(
  db: JubicareDb,
  auth: AuthContext,
  patients: readonly PatientRow[],
): Promise<PatientRowContext> {
  const ids = patients.map((p) => p.id);
  const [lk, appts] = await Promise.all([
    Lookups.load(db),
    db.appointments.where('patientId').anyOf(ids).toArray(),
  ]);
  const latest = latestByPatient(appts);
  const joins = await loadClinicalJoins(
    db,
    [...latest.values()].map((a) => a.id),
  );
  return { lk, latest, joins, partnerShortName: auth.partner.shortName, today: auth.today };
}

export function medicineLines(
  appointmentId: number,
  ctx: Pick<PatientRowContext, 'joins' | 'lk'>,
): MedicineLine[] {
  return (ctx.joins.prescription.get(appointmentId) ?? []).map((rx) => ({
    medicineId: toStr(rx.medicineId),
    name: ctx.lk.medicineName(rx.medicineId),
    quantity: rx.quantity,
  }));
}

const names = (ids: number[] | undefined, name: (id: number) => string): string[] =>
  (ids ?? []).map(name);
const options = (ids: number[] | undefined, name: (id: number) => string): IdName[] =>
  (ids ?? []).map((id) => ({ id: toStr(id), name: name(id) }));

export function toPatientRowDto(p: PatientRow, ctx: PatientRowContext): PatientRowDto {
  const latest = ctx.latest.get(p.id);
  const aid = latest?.id ?? -1;
  return {
    id: toStr(p.id),
    displayId: patientDisplayId(p.id, ctx.partnerShortName),
    uniqueCode: p.uniqueCode,
    name: p.name,
    ageYears: effectiveAge(p, ctx.today),
    gender: p.gender,
    contactNo: p.contactNo,
    villageName: ctx.lk.villageName(p.villageId),
    blockName: ctx.lk.blockName(p.blockId),
    districtName: ctx.lk.districtName(p.districtId),
    stateName: ctx.lk.stateName(p.stateId),
    latestAppointmentDate: latest?.appointmentDate ?? null,
    symptoms: names(ctx.joins.symptomIds.get(aid), ctx.lk.symptomName),
    diseases: names(ctx.joins.diseaseIds.get(aid), ctx.lk.diseaseName),
    medicines: medicineLines(aid, ctx).map((m) => m.name),
    addedBy: ctx.lk.staffName(p.registeredBy) ?? '',
    createdAt: p.createdAt,
  };
}

export function toLatestCase(
  a: AppointmentRow,
  ctx: Pick<PatientRowContext, 'joins' | 'lk'>,
): LatestCase {
  return {
    appointmentId: toStr(a.id),
    appointmentDate: a.appointmentDate,
    counsellorName: ctx.lk.staffName(a.counsellorId) ?? '',
    doctorName: ctx.lk.staffName(a.doctorId),
    pharmacistName: ctx.lk.staffName(a.pharmacistId),
    symptoms: options(ctx.joins.symptomIds.get(a.id), ctx.lk.symptomName),
    diseases: options(ctx.joins.diseaseIds.get(a.id), ctx.lk.diseaseName),
    medicines: medicineLines(a.id, ctx),
    vitals: vitalsOf(a),
    caseStatus: a.caseStatus,
    deliveryStatus: a.deliveryStatus,
    doctorRemarks: a.doctorRemarks,
  };
}

export function toPatientDetail(p: PatientRow, ctx: PatientRowContext): PatientDetail {
  const latest = ctx.latest.get(p.id);
  return {
    id: toStr(p.id),
    displayId: patientDisplayId(p.id, ctx.partnerShortName),
    uniqueCode: p.uniqueCode,
    name: p.name,
    gender: p.gender,
    ageYears: effectiveAge(p, ctx.today),
    ageMonths: p.ageMonths,
    dob: p.dob,
    contactNo: p.contactNo,
    bloodGroup: p.bloodGroup,
    heightCm: p.heightCm,
    weightKg: p.weightKg,
    category: p.category,
    isPwd: p.isPwd,
    pinCode: p.pinCode,
    address: p.address,
    villageId: toStr(p.villageId),
    villageName: ctx.lk.villageName(p.villageId),
    blockId: toStr(p.blockId),
    blockName: ctx.lk.blockName(p.blockId),
    districtId: toStr(p.districtId),
    districtName: ctx.lk.districtName(p.districtId),
    stateId: toStr(p.stateId),
    stateName: ctx.lk.stateName(p.stateId),
    registeredByName: ctx.lk.staffName(p.registeredBy) ?? '',
    createdAt: p.createdAt,
    latestCase: latest ? toLatestCase(latest, ctx) : null,
  };
}
