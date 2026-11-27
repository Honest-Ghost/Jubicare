/** Patients (04 §4): scoped list, lookup, profile, history, OPD card and the AD-24 report. */
import type {
  PatientCandidate,
  PatientDetail,
  PatientHistoryItem,
  PatientListQuery,
  PatientLookupQuery,
  PatientReportRow,
  PatientRow as PatientRowDto,
  OpdCard,
} from '@contracts/schemas/patients';
import type { JubicareDb } from '../db';
import type { PatientRow } from '../db-types';
import { decryptNationalId } from '../lib/crypto';
import { isWithin } from '../lib/dates';
import { notFound } from '../lib/errors';
import { matchesQuery, toId, toStr } from '../lib/text';
import { inScope, type AuthContext } from './auth-context';
import { Lookups } from './lookups';
import {
  loadPatientRowContext,
  medicineLines,
  toPatientDetail,
  toPatientRowDto,
  type PatientRowContext,
} from './patient-mappers';
import { appointmentsInScope, loadClinicalJoins, patientsInScope } from './queries';
import { effectiveAge } from './rules/age-rules';

interface PatientFilters {
  stateId?: string;
  districtId?: string;
  blockId?: string;
  villageId?: string;
  q?: string;
  fromDate?: string;
  toDate?: string;
}

function matchesLocation(p: PatientRow, f: PatientFilters): boolean {
  return (
    (!f.stateId || p.stateId === toId(f.stateId)) &&
    (!f.districtId || p.districtId === toId(f.districtId)) &&
    (!f.blockId || p.blockId === toId(f.blockId)) &&
    (!f.villageId || p.villageId === toId(f.villageId))
  );
}

/** Filters + sorts (latest appointment first) and maps rows; date range applies to the latest appointment. */
async function filteredRows(
  db: JubicareDb,
  auth: AuthContext,
  f: PatientFilters,
): Promise<{ rows: PatientRowDto[]; ctx: PatientRowContext; patients: PatientRow[] }> {
  const candidates = (await patientsInScope(db, auth)).filter(
    (p) => matchesLocation(p, f) && matchesQuery(f.q, p.name, p.contactNo, p.uniqueCode),
  );
  const ctx = await loadPatientRowContext(db, auth, candidates);
  const visitDate = (p: PatientRow) =>
    ctx.latest.get(p.id)?.appointmentDate ?? p.createdAt.slice(0, 10);
  const patients = candidates
    .filter((p) => (!f.fromDate && !f.toDate) || isWithin(visitDate(p), f.fromDate, f.toDate))
    .sort((a, b) => visitDate(b).localeCompare(visitDate(a)) || b.id - a.id);
  return { rows: patients.map((p) => toPatientRowDto(p, ctx)), ctx, patients };
}

export async function listPatients(
  db: JubicareDb,
  auth: AuthContext,
  query: PatientListQuery,
): Promise<PatientRowDto[]> {
  return (await filteredRows(db, auth, query)).rows;
}

export interface PatientReportSource {
  readonly rows: PatientRowDto[];
  /** Encrypted national id per patient id; decrypted only for rows actually returned. */
  readonly encrypted: ReadonlyMap<string, string | null>;
}

export async function patientReportSource(
  db: JubicareDb,
  auth: AuthContext,
  query: PatientFilters,
): Promise<PatientReportSource> {
  const { rows, patients } = await filteredRows(db, auth, query);
  return { rows, encrypted: new Map(patients.map((p) => [toStr(p.id), p.nationalIdEnc])) };
}

/** RULE: National id is decrypted only for AD-24 rows being returned, for ADMIN, and never logged (A-07). */
export function withNationalIds(
  rows: readonly PatientRowDto[],
  encrypted: ReadonlyMap<string, string | null>,
): Promise<PatientReportRow[]> {
  return Promise.all(
    rows.map(async (r) => {
      const enc = encrypted.get(r.id);
      return { ...r, nationalId: enc ? await decryptNationalId(enc) : null };
    }),
  );
}

/** Online search for CO-05 / CO-06: exact contact, exact unique code, or name contains. */
export async function lookupPatients(
  db: JubicareDb,
  auth: AuthContext,
  query: PatientLookupQuery,
): Promise<PatientCandidate[]> {
  if (!query.contact && !query.code && !query.q) return [];
  const code = query.code?.toUpperCase();
  const hits = (await patientsInScope(db, auth)).filter(
    (p) =>
      (query.contact && p.contactNo === query.contact) ||
      (code && p.uniqueCode?.toUpperCase() === code) ||
      (query.q && matchesQuery(query.q, p.name)),
  );
  const lk = await Lookups.load(db);
  return hits.slice(0, 20).map((p) => ({
    id: toStr(p.id),
    name: p.name,
    gender: p.gender,
    ageYears: effectiveAge(p, auth.today),
    ageMonths: p.ageMonths,
    dob: p.dob,
    contactNo: p.contactNo,
    uniqueCode: p.uniqueCode,
    villageId: toStr(p.villageId),
    villageName: lk.villageName(p.villageId),
    blockId: toStr(p.blockId),
  }));
}

/** Loads a patient visible to the caller, or NOT_FOUND (never leak existence across scope). */
export async function visiblePatient(
  db: JubicareDb,
  auth: AuthContext,
  id: number,
): Promise<PatientRow> {
  const p = await db.patients.get(id);
  if (!p || p.partnerId !== auth.partner.id || !inScope(auth, p.villageId))
    throw notFound('Patient');
  if (auth.user.role === 'DOCTOR') {
    const own = (await appointmentsInScope(db, auth)).some((a) => a.patientId === id);
    if (!own) throw notFound('Patient');
  }
  return p;
}

export async function patientDetail(
  db: JubicareDb,
  auth: AuthContext,
  id: number,
): Promise<PatientDetail> {
  const p = await visiblePatient(db, auth, id);
  return toPatientDetail(p, await loadPatientRowContext(db, auth, [p]));
}

export async function patientHistory(
  db: JubicareDb,
  auth: AuthContext,
  id: number,
): Promise<PatientHistoryItem[]> {
  await visiblePatient(db, auth, id);
  const appts = (await db.appointments.where('patientId').equals(id).toArray()).sort(
    (a, b) => b.appointmentDate.localeCompare(a.appointmentDate) || b.id - a.id,
  );
  const [lk, joins] = await Promise.all([
    Lookups.load(db),
    loadClinicalJoins(
      db,
      appts.map((a) => a.id),
    ),
  ]);
  return appts.map((a) => ({
    appointmentId: toStr(a.id),
    appointmentDate: a.appointmentDate,
    doctorName: lk.staffName(a.doctorId),
    caseStatus: a.caseStatus,
    symptoms: (joins.symptomIds.get(a.id) ?? []).map(lk.symptomName),
    diseases: (joins.diseaseIds.get(a.id) ?? []).map(lk.diseaseName),
    medicines: medicineLines(a.id, { joins, lk }),
    doctorRemarks: a.doctorRemarks,
  }));
}

export async function opdCard(db: JubicareDb, auth: AuthContext, id: number): Promise<OpdCard> {
  const patient = await patientDetail(db, auth, id);
  const doctorId = patient.latestCase
    ? (await db.appointments.get(toId(patient.latestCase.appointmentId)))?.doctorId
    : null;
  const doctor = doctorId ? await db.staffProfiles.get(doctorId) : undefined;
  const { partner } = auth;
  return {
    patient,
    doctor: doctor
      ? {
          name: doctor.fullName,
          registrationNo: doctor.registrationNo,
          signatureUrl: doctor.signatureImageId ? `/files/${doctor.signatureImageId}` : null,
        }
      : null,
    partner: {
      name: partner.name,
      shortName: partner.shortName,
      logoUrl: partner.logoUrl,
      techPartnerName: partner.techPartnerName,
    },
  };
}
