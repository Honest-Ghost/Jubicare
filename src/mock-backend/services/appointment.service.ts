/** Appointments (04 §5, CO-05/CO-06): booking, listing, status counts and doctor assignment. */
import type {
  AppointmentCreate,
  AppointmentCreated,
  AppointmentListQuery,
  AppointmentRow as AppointmentDto,
  AppointmentStatusSummary,
  NewPatientInput,
} from '@contracts/schemas/appointments';
import type { JubicareDb } from '../db';
import type { AppointmentRow, PatientRow, StaffProfileRow } from '../db-types';
import { isWithin } from '../lib/dates';
import { encryptNationalId } from '../lib/crypto';
import { conflict, forbidden, must, notFound, validationError } from '../lib/errors';
import { matchesQuery, toId, toStr, toStrOrNull } from '../lib/text';
import { inScope, requireStaff, staffVillageIds, type AuthContext } from './auth-context';
import { Lookups } from './lookups';
import { appointmentsInScope, loadClinicalJoins } from './queries';
import { newAppointmentRow, newPatientRow } from './appointment-builders';
import { visiblePatient } from './patient.service';
import { assertAssignable, assignmentOf } from './rules/case-rules';
import { familyCodeRoot, memberUniqueCode } from './rules/codes';
import { effectiveAge } from './rules/age-rules';

export async function toAppointmentDtos(
  db: JubicareDb,
  auth: AuthContext,
  rows: AppointmentRow[],
): Promise<AppointmentDto[]> {
  const [lk, patients, joins] = await Promise.all([
    Lookups.load(db),
    db.patients.bulkGet(rows.map((a) => a.patientId)),
    loadClinicalJoins(
      db,
      rows.map((a) => a.id),
    ),
  ]);
  return rows.map((a, i) => {
    const p = patients[i] as PatientRow;
    return {
      id: toStr(a.id),
      patientId: toStr(a.patientId),
      patientName: p.name,
      gender: p.gender,
      ageYears: effectiveAge(p, auth.today),
      contactNo: p.contactNo,
      uniqueCode: p.uniqueCode,
      villageName: lk.villageName(a.villageId),
      appointmentDate: a.appointmentDate,
      doctorId: toStrOrNull(a.doctorId),
      doctorName: lk.staffName(a.doctorId),
      assignment: assignmentOf(a.doctorId),
      caseStatus: a.caseStatus,
      deliveryStatus: a.deliveryStatus,
      symptoms: (joins.symptomIds.get(a.id) ?? []).map(lk.symptomName),
    };
  });
}

/** RULE: A doctor can be assigned only if ACTIVE and their scope overlaps the appointment's village. */
async function assertAssignableDoctor(
  db: JubicareDb,
  auth: AuthContext,
  doctorId: number,
  villageId: number,
): Promise<StaffProfileRow> {
  const doctor = await db.staffProfiles.get(doctorId);
  if (
    !doctor ||
    doctor.role !== 'DOCTOR' ||
    doctor.partnerId !== auth.partner.id ||
    doctor.status !== 'ACTIVE'
  ) {
    throw validationError([{ field: 'doctorId', message: 'Select an active doctor' }]);
  }
  if (!(await staffVillageIds(db, doctor)).includes(villageId)) {
    throw validationError([
      { field: 'doctorId', message: "This doctor does not cover the patient's village" },
    ]);
  }
  return doctor;
}

/** Finds the patient for a booking: existing id, or match by unique code, or create a new one. */
async function resolvePatient(
  db: JubicareDb,
  auth: AuthContext,
  input: AppointmentCreate['patient'],
): Promise<PatientRow> {
  if ('existingPatientId' in input) return visiblePatient(db, auth, toId(input.existingPatientId));
  const p = input as NewPatientInput;
  const village = must(await db.villages.get(toId(p.villageId)), 'Village');
  if (!inScope(auth, village.id)) throw forbidden('This village is outside your area.');
  const code =
    p.codePart1 && p.codePart2 && p.memberNo
      ? memberUniqueCode(familyCodeRoot(p.codePart1, p.codePart2), p.memberNo)
      : null;
  if (code) {
    const existing = await db.patients.where('uniqueCode').equals(code).first();
    if (existing && existing.partnerId === auth.partner.id) return existing;
  }
  const family = code
    ? await db.families
        .where('[partnerId+codeRoot]')
        .equals([auth.partner.id, code.replace(/-\d+$/, '')])
        .first()
    : undefined;
  const nationalIdEnc = p.nationalId ? await encryptNationalId(p.nationalId) : null;
  const id = await db.patients.add(
    newPatientRow(
      auth.partner.id,
      p,
      village,
      code,
      family?.id ?? null,
      requireStaff(auth).id,
      nationalIdEnc,
    ),
  );
  return must(await db.patients.get(id));
}

/**
 * RULE: Booking creates an appointment in the patient's geography. With a doctor it starts
 * ASSIGNED + PENDING; without one it is NOT_ASSIGNED. Paid fees require an amount.
 */
export async function createAppointment(
  db: JubicareDb,
  auth: AuthContext,
  body: AppointmentCreate,
): Promise<AppointmentCreated> {
  const counsellor = requireStaff(auth);
  const patient = await resolvePatient(db, auth, body.patient);
  if (body.doctorId) await assertAssignableDoctor(db, auth, toId(body.doctorId), patient.villageId);
  if (body.pregnancy) {
    if (patient.gender !== 'FEMALE')
      throw validationError([
        { field: 'pregnancy', message: 'Only a female patient can be marked pregnant' },
      ]);
    const existing = await db.pregnantRecords.where('patientId').equals(patient.id).first();
    const rec = {
      partnerId: auth.partner.id,
      patientId: patient.id,
      trimester: body.pregnancy.trimester,
      lmpDate: body.pregnancy.lmpDate ?? null,
      isActive: true,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    if (existing) await db.pregnantRecords.update(existing.id, rec);
    else await db.pregnantRecords.add(rec as never);
  }
  const symptomIds = [...new Set((body.symptomIds ?? []).map(toId))];
  const id = await db.transaction('rw', db.appointments, db.appointmentSymptoms, async () => {
    const appointmentId = await db.appointments.add(
      newAppointmentRow(auth.partner.id, body, patient, counsellor.id),
    );
    await db.appointmentSymptoms.bulkAdd(
      symptomIds.map((symptomId) => ({ appointmentId, symptomId })),
    );
    return appointmentId;
  });
  const [dto] = await toAppointmentDtos(db, auth, [must(await db.appointments.get(id))]);
  return { appointment: dto as AppointmentDto, patientId: toStr(patient.id) };
}

export async function listAppointments(
  db: JubicareDb,
  auth: AuthContext,
  q: AppointmentListQuery,
): Promise<AppointmentDto[]> {
  const rows = (await appointmentsInScope(db, auth)).filter(
    (a) =>
      (!q.assignment || assignmentOf(a.doctorId) === q.assignment) &&
      (!q.villageId || a.villageId === toId(q.villageId)) &&
      isWithin(a.appointmentDate, q.fromDate, q.toDate),
  );
  const sorted = rows.sort(
    (a, b) => b.appointmentDate.localeCompare(a.appointmentDate) || b.id - a.id,
  );
  const dtos = await toAppointmentDtos(db, auth, sorted);
  const code = q.code?.toUpperCase();
  return dtos.filter(
    (d) =>
      matchesQuery(q.q, d.patientName, d.contactNo) &&
      (!code || d.uniqueCode?.toUpperCase() === code),
  );
}

export async function statusSummary(
  db: JubicareDb,
  auth: AuthContext,
): Promise<AppointmentStatusSummary> {
  const rows = await appointmentsInScope(db, auth);
  const assigned = rows.filter((a) => a.doctorId !== null).length;
  return { assigned, notAssigned: rows.length - assigned };
}

export async function assignDoctor(
  db: JubicareDb,
  auth: AuthContext,
  appointmentId: number,
  doctorId: number,
): Promise<AppointmentDto> {
  const appt = await db.appointments.get(appointmentId);
  if (!appt || appt.partnerId !== auth.partner.id || !inScope(auth, appt.villageId))
    throw notFound('Appointment');
  assertAssignable(appt);
  await assertAssignableDoctor(db, auth, doctorId, appt.villageId);
  if (appt.doctorId === doctorId) throw conflict('This doctor is already assigned');
  await db.appointments.update(appointmentId, { doctorId, updatedAt: new Date().toISOString() });
  const [dto] = await toAppointmentDtos(db, auth, [must(await db.appointments.get(appointmentId))]);
  return dto as AppointmentDto;
}
