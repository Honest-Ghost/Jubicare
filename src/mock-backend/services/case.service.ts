/** Cases (04 §5, DR-01…DR-05, CO-14): counts, lists, full case and doctor submit. */
import type {
  CaseDetail,
  CaseListQuery,
  CaseRow,
  CaseSubmit,
  CaseSummary,
  PendingByDistrict,
} from '@contracts/schemas/appointments';
import type { JubicareDb } from '../db';
import type { AppointmentRow, PatientRow } from '../db-types';
import { forbidden, must, notFound } from '../lib/errors';
import { matchesQuery, toId, toStr, toStrOrNull } from '../lib/text';
import { inScope, requireStaff, type AuthContext } from './auth-context';
import { Lookups } from './lookups';
import { appointmentsInScope, loadClinicalJoins, vitalsOf, vitalsPatch } from './queries';
import { assertSubmittable, deliveryStatusOnSubmit } from './rules/case-rules';
import { effectiveAge } from './rules/age-rules';

/** Cases = assigned appointments (a NOT_ASSIGNED appointment is not yet a case). */
async function casesInScope(db: JubicareDb, auth: AuthContext): Promise<AppointmentRow[]> {
  return (await appointmentsInScope(db, auth)).filter((a) => a.doctorId !== null);
}

/**
 * RULE (01 §3.2): Counsellor — totalAssigned = assigned appointments in scope, split into
 * attended + notAttended. Doctor — pending and attended counts of their own cases.
 */
export async function caseSummary(db: JubicareDb, auth: AuthContext): Promise<CaseSummary> {
  const cases = await casesInScope(db, auth);
  const attended = cases.filter((a) => a.caseStatus === 'ATTENDED').length;
  if (auth.user.role === 'DOCTOR')
    return { role: 'DOCTOR', pending: cases.length - attended, attended };
  return {
    role: 'COUNSELLOR',
    totalAssigned: cases.length,
    attended,
    notAttended: cases.length - attended,
  };
}

export async function pendingByDistrict(
  db: JubicareDb,
  auth: AuthContext,
): Promise<PendingByDistrict> {
  const lk = await Lookups.load(db);
  const counts = new Map<number, number>();
  for (const a of await casesInScope(db, auth))
    if (a.caseStatus === 'PENDING') counts.set(a.districtId, (counts.get(a.districtId) ?? 0) + 1);
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .map(([id, count]) => ({ districtId: toStr(id), districtName: lk.districtName(id), count }));
}

export async function listCases(
  db: JubicareDb,
  auth: AuthContext,
  q: CaseListQuery,
): Promise<CaseRow[]> {
  const rows = (await casesInScope(db, auth))
    .filter(
      (a) =>
        (!q.status || a.caseStatus === q.status) &&
        (!q.districtId || a.districtId === toId(q.districtId)) &&
        (!q.villageId || a.villageId === toId(q.villageId)),
    )
    .sort((a, b) => b.appointmentDate.localeCompare(a.appointmentDate) || b.id - a.id);
  const [lk, patients, joins] = await Promise.all([
    Lookups.load(db),
    db.patients.bulkGet(rows.map((a) => a.patientId)),
    loadClinicalJoins(
      db,
      rows.map((a) => a.id),
    ),
  ]);
  return rows
    .map((a, i): CaseRow => {
      const p = patients[i] as PatientRow;
      return {
        id: toStr(a.id),
        patientId: toStr(p.id),
        patientName: p.name,
        gender: p.gender,
        ageYears: effectiveAge(p, auth.today),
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
    })
    .filter((r) => matchesQuery(q.q, r.patientName));
}

/**
 * RULE: Case visibility — doctor: own cases only; counsellor/pharmacist: cases in village scope;
 * admin: partner. Anything else is NOT_FOUND (doctor A cannot read doctor B's case).
 */
async function visibleCase(db: JubicareDb, auth: AuthContext, id: number): Promise<AppointmentRow> {
  const a = await db.appointments.get(id);
  const ownDoctor = auth.user.role !== 'DOCTOR' || a?.doctorId === auth.staff?.id;
  if (!a || a.partnerId !== auth.partner.id || !inScope(auth, a.villageId) || !ownDoctor)
    throw notFound('Case');
  return a;
}

export async function caseDetail(
  db: JubicareDb,
  auth: AuthContext,
  id: number,
): Promise<CaseDetail> {
  const a = await visibleCase(db, auth, id);
  const [lk, p, joins] = await Promise.all([
    Lookups.load(db),
    db.patients.get(a.patientId),
    loadClinicalJoins(db, [a.id]),
  ]);
  const patient = must(p, 'Patient');
  const opt = (ids: number[] | undefined, name: (n: number) => string) =>
    (ids ?? []).map((n) => ({ id: toStr(n), name: name(n) }));
  return {
    id: toStr(a.id),
    appointmentDate: a.appointmentDate,
    caseStatus: a.caseStatus,
    attendedAt: a.attendedAt,
    deliveryStatus: a.deliveryStatus,
    deliveredAt: a.deliveredAt,
    patient: {
      id: toStr(patient.id),
      name: patient.name,
      uniqueCode: patient.uniqueCode,
      gender: patient.gender,
      ageYears: effectiveAge(patient, auth.today),
      contactNo: patient.contactNo,
      heightCm: patient.heightCm,
      weightKg: patient.weightKg,
      bloodGroup: patient.bloodGroup,
      pinCode: patient.pinCode,
      address: patient.address,
      stateName: lk.stateName(patient.stateId),
      districtName: lk.districtName(patient.districtId),
      blockName: lk.blockName(patient.blockId),
      villageName: lk.villageName(patient.villageId),
    },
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

/**
 * RULE: Submit (own, PENDING case only) records vitals, diseases (≥1), prescription lines and
 * remarks in one transaction, sets ATTENDED + attendedAt, and delivery PENDING / NOT_REQUIRED.
 */
export async function submitCase(
  db: JubicareDb,
  auth: AuthContext,
  id: number,
  body: CaseSubmit,
): Promise<CaseDetail> {
  const doctor = requireStaff(auth);
  if (doctor.role !== 'DOCTOR') throw forbidden();
  await visibleCase(db, auth, id);
  const now = new Date().toISOString();
  await db.transaction(
    'rw',
    db.appointments,
    db.appointmentDiseases,
    db.prescriptionItems,
    async () => {
      const current = must(await db.appointments.get(id), 'Case'); // re-read inside the transaction (FOR UPDATE)
      assertSubmittable(current, doctor.id);
      await db.appointmentDiseases.bulkAdd(
        [...new Set(body.diseaseIds)].map((d) => ({ appointmentId: id, diseaseId: toId(d) })),
      );
      await db.prescriptionItems.bulkAdd(
        body.prescription.map((l) => ({
          appointmentId: id,
          medicineId: toId(l.medicineId),
          quantity: l.quantity,
        })),
      );
      await db.appointments.update(id, {
        ...vitalsPatch(body.vitals),
        caseStatus: 'ATTENDED',
        attendedAt: now,
        doctorRemarks: body.doctorRemarks ?? null,
        deliveryStatus: deliveryStatusOnSubmit(body.prescription.length),
        updatedAt: now,
      });
    },
  );
  return caseDetail(db, auth, id);
}
