/** Staff summaries (AD-07/AD-10/AD-13) and the doctor assignment dropdown. */
import type { StaffRoleSlug } from '@contracts/enums';
import type { DoctorOption, StaffPatientRow, StaffSummary } from '@contracts/schemas/staff';
import type { JubicareDb } from '../db';
import type { AppointmentRow, PatientRow, StaffProfileRow } from '../db-types';
import { matchesQuery, toId, toStr } from '../lib/text';
import { staffVillageIds, type AuthContext } from './auth-context';
import { Lookups } from './lookups';
import { latestByPatient, loadClinicalJoins, type ClinicalJoins } from './queries';
import { staffOfRole, toStaffDetail } from './staff.service';

/** RULE: A staff member's appointments — doctor: assigned to them; counsellor: booked by them; pharmacist: in their village access. */
async function appointmentsOf(db: JubicareDb, staff: StaffProfileRow): Promise<AppointmentRow[]> {
  if (staff.role === 'DOCTOR') return db.appointments.where('doctorId').equals(staff.id).toArray();
  if (staff.role === 'COUNSELLOR')
    return db.appointments.where('counsellorId').equals(staff.id).toArray();
  return db.appointments
    .where('villageId')
    .anyOf(await staffVillageIds(db, staff))
    .toArray();
}

/** RULE: Pending = assigned cases not yet attended (pharmacist: deliveries pending). */
const isPendingFor = (staff: StaffProfileRow) => (a: AppointmentRow) =>
  staff.role === 'PHARMACIST'
    ? a.deliveryStatus === 'PENDING'
    : a.doctorId !== null && a.caseStatus === 'PENDING';

/** RULE: Pending = cases not yet attended (pharmacist: deliveries pending); Today = appointments dated today. */
export async function staffSummary(
  db: JubicareDb,
  auth: AuthContext,
  slug: StaffRoleSlug,
  id: number,
): Promise<StaffSummary> {
  const staff = await staffOfRole(db, auth, slug, id);
  const appts = await appointmentsOf(db, staff);
  const isPending = isPendingFor(staff);
  const profile = await toStaffDetail(db, auth, staff);
  return {
    profile,
    totalAppointments: appts.length,
    pendingCases: appts.filter(isPending).length,
    todayCases: appts.filter((a) => a.appointmentDate === auth.today).length,
    lastSyncedAt: profile.lastSyncedAt,
  };
}

interface StaffPatientsFilter {
  stateId?: string;
  districtId?: string;
  q?: string;
  pending?: boolean;
}

type PatientPair = [PatientRow, AppointmentRow | undefined];

/** Pending view: one row per pending case. Otherwise one row per patient (counsellor: patients they registered). */
async function patientPairs(
  db: JubicareDb,
  staff: StaffProfileRow,
  appts: AppointmentRow[],
  pending: boolean,
): Promise<PatientPair[]> {
  const latest = latestByPatient(appts);
  const registered =
    staff.role === 'COUNSELLOR' && !pending
      ? await db.patients.where('registeredBy').equals(staff.id).toArray()
      : null;
  const ids = registered
    ? registered.map((p) => p.id)
    : pending
      ? appts.map((a) => a.patientId)
      : [...latest.keys()];
  const rows = await db.patients.bulkGet([...new Set(ids)]);
  const patients = new Map(rows.filter((p): p is PatientRow => !!p).map((p) => [p.id, p]));
  if (pending) return appts.map((a) => [patients.get(a.patientId) as PatientRow, a]);
  return [...patients.values()].map((p) => [p, latest.get(p.id)]);
}

function toStaffPatientRow(
  [p, a]: PatientPair,
  lk: Lookups,
  joins: ClinicalJoins,
): StaffPatientRow {
  return {
    patientId: toStr(p.id),
    appointmentId: a ? toStr(a.id) : null,
    name: p.name,
    uniqueCode: p.uniqueCode,
    contactNo: p.contactNo,
    location: `${lk.villageName(p.villageId)}, ${lk.blockName(p.blockId)}`,
    stateName: lk.stateName(p.stateId),
    districtName: lk.districtName(p.districtId),
    registrationDate: p.createdAt.slice(0, 10),
    symptoms: (a ? (joins.symptomIds.get(a.id) ?? []) : []).map(lk.symptomName),
    diseases: (a ? (joins.diseaseIds.get(a.id) ?? []) : []).map(lk.diseaseName),
    bp: a?.bpHigh && a.bpLow ? `${a.bpHigh}/${a.bpLow}` : null,
  };
}

export async function staffPatients(
  db: JubicareDb,
  auth: AuthContext,
  slug: StaffRoleSlug,
  id: number,
  f: StaffPatientsFilter,
): Promise<StaffPatientRow[]> {
  const staff = await staffOfRole(db, auth, slug, id);
  const all = await appointmentsOf(db, staff);
  const appts = f.pending ? all.filter(isPendingFor(staff)) : all;
  const pairs = await patientPairs(db, staff, appts, f.pending === true);
  const [lk, joins] = await Promise.all([
    Lookups.load(db),
    loadClinicalJoins(
      db,
      pairs.flatMap(([, a]) => (a ? [a.id] : [])),
    ),
  ]);
  const matches = ([p]: PatientPair) =>
    (!f.stateId || p.stateId === toId(f.stateId)) &&
    (!f.districtId || p.districtId === toId(f.districtId)) &&
    matchesQuery(f.q, p.name, p.contactNo, p.uniqueCode);
  const dateOf = ([p, a]: PatientPair) => a?.appointmentDate ?? p.createdAt;
  return pairs
    .filter(matches)
    .sort((x, y) => dateOf(y).localeCompare(dateOf(x)))
    .map((pair) => toStaffPatientRow(pair, lk, joins));
}

/** RULE: The assignment dropdown lists ACTIVE doctors whose scope overlaps the caller's villages. */
export async function doctorOptions(db: JubicareDb, auth: AuthContext): Promise<DoctorOption[]> {
  const doctors = (await db.staffProfiles.where('role').equals('DOCTOR').toArray()).filter(
    (d) => d.partnerId === auth.partner.id && d.status === 'ACTIVE',
  );
  const visible: StaffProfileRow[] = [];
  for (const d of doctors) {
    const ids = await staffVillageIds(db, d);
    if (auth.villageIds === null || ids.some((v) => auth.villageIds?.has(v))) visible.push(d);
  }
  return visible
    .sort((a, b) => a.fullName.localeCompare(b.fullName))
    .map((d) => ({ id: toStr(d.id), name: d.fullName, registrationNo: d.registrationNo }));
}
