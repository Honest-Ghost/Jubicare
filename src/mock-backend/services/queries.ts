/**
 * Scoped reads shared by services. Every list goes through these so scope is enforced in one
 * place (the PHP equivalent: `AND partner_id = :p AND village_id IN (:scope)` in SQL, 02 §7.2).
 */
import type { Vitals } from '@contracts/schemas/common';
import type { JubicareDb } from '../db';
import type { AppointmentRow, PatientRow, PrescriptionItemRow } from '../db-types';
import type { AuthContext } from './auth-context';

/**
 * RULE: Appointment visibility — ADMIN: whole partner; DOCTOR: only appointments assigned to
 * them (within scope); COUNSELLOR and PHARMACIST: appointments in their village scope.
 */
export async function appointmentsInScope(
  db: JubicareDb,
  auth: AuthContext,
): Promise<AppointmentRow[]> {
  const partnerId = auth.partner.id;
  if (auth.user.role === 'DOCTOR' && auth.staff) {
    const own = await db.appointments.where('doctorId').equals(auth.staff.id).toArray();
    return own.filter((a) => a.partnerId === partnerId);
  }
  if (auth.villageIds === null)
    return db.appointments.where('partnerId').equals(partnerId).toArray();
  const rows = await db.appointments
    .where('villageId')
    .anyOf([...auth.villageIds])
    .toArray();
  return rows.filter((a) => a.partnerId === partnerId);
}

/** Patients registered in the caller's scope (doctors: patients with an appointment assigned to them). */
export async function patientsInScope(db: JubicareDb, auth: AuthContext): Promise<PatientRow[]> {
  const partnerId = auth.partner.id;
  if (auth.user.role === 'DOCTOR') {
    const ids = [...new Set((await appointmentsInScope(db, auth)).map((a) => a.patientId))];
    return db.patients.bulkGet(ids).then((rows) => rows.filter((p): p is PatientRow => !!p));
  }
  if (auth.villageIds === null) return db.patients.where('partnerId').equals(partnerId).toArray();
  const rows = await db.patients
    .where('villageId')
    .anyOf([...auth.villageIds])
    .toArray();
  return rows.filter((p) => p.partnerId === partnerId);
}

/** Symptoms, diseases and prescription lines for a set of appointments (one round-trip each). */
export interface ClinicalJoins {
  readonly symptomIds: Map<number, number[]>;
  readonly diseaseIds: Map<number, number[]>;
  readonly prescription: Map<number, PrescriptionItemRow[]>;
}

function group<T>(rows: T[], key: (r: T) => number): Map<number, T[]> {
  const map = new Map<number, T[]>();
  for (const r of rows) map.set(key(r), [...(map.get(key(r)) ?? []), r]);
  return map;
}

export async function loadClinicalJoins(
  db: JubicareDb,
  appointmentIds: readonly number[],
): Promise<ClinicalJoins> {
  const ids = [...appointmentIds];
  const [symptoms, diseases, rx] = await Promise.all([
    db.appointmentSymptoms.where('appointmentId').anyOf(ids).toArray(),
    db.appointmentDiseases.where('appointmentId').anyOf(ids).toArray(),
    db.prescriptionItems.where('appointmentId').anyOf(ids).toArray(),
  ]);
  const ids_ = (
    m: Map<number, { symptomId?: number; diseaseId?: number }[]>,
    k: 'symptomId' | 'diseaseId',
  ) => new Map([...m].map(([id, rows]) => [id, rows.map((r) => r[k] as number)]));
  return {
    symptomIds: ids_(
      group(symptoms, (r) => r.appointmentId),
      'symptomId',
    ),
    diseaseIds: ids_(
      group(diseases, (r) => r.appointmentId),
      'diseaseId',
    ),
    prescription: group(rx, (r) => r.appointmentId),
  };
}

/** RULE: The latest case of a patient is the appointment with the greatest (date, id). */
export function latestByPatient(
  appointments: readonly AppointmentRow[],
): Map<number, AppointmentRow> {
  const latest = new Map<number, AppointmentRow>();
  for (const a of appointments) {
    const cur = latest.get(a.patientId);
    if (
      !cur ||
      a.appointmentDate > cur.appointmentDate ||
      (a.appointmentDate === cur.appointmentDate && a.id > cur.id)
    ) {
      latest.set(a.patientId, a);
    }
  }
  return latest;
}

export function vitalsOf(a: AppointmentRow): Vitals {
  return {
    bpLow: a.bpLow,
    bpHigh: a.bpHigh,
    sugarMgdl: a.sugarMgdl,
    temperatureF: a.temperatureF,
    spo2: a.spo2,
    pulseBpm: a.pulseBpm,
    hemoglobin: a.hemoglobin,
  };
}

/** Vitals body → row columns (missing keys keep their current value). */
export function vitalsPatch(v: Vitals | undefined): Partial<AppointmentRow> {
  if (!v) return {};
  const patch: Partial<AppointmentRow> = {};
  for (const key of Object.keys(v) as (keyof Vitals)[]) {
    if (v[key] !== undefined) patch[key] = v[key] ?? null;
  }
  return patch;
}
