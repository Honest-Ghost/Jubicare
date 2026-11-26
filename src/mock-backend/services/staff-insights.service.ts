/** Staff summaries (AD-07/AD-10/AD-13) and the doctor assignment dropdown. */
import type { StaffRoleSlug } from '@contracts/enums';
import type { DoctorOption, StaffPatientRow, StaffSummary } from '@contracts/schemas/staff';
import type { JubicareDb } from '../db';
import type { AppointmentRow, PatientRow, StaffProfileRow } from '../db-types';
import { matchesQuery, toId, toStr } from '../lib/text';
import { staffVillageIds, type AuthContext } from './auth-context';
import { Lookups } from './lookups';
import { latestByPatient, loadClinicalJoins } from './queries';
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

/** RULE: Pending = cases not yet attended (pharmacist: deliveries pending); Today = appointments dated today. */
export async function staffSummary(
  db: JubicareDb,
  auth: AuthContext,
  slug: StaffRoleSlug,
  id: number,
): Promise<StaffSummary> {
  const staff = await staffOfRole(db, auth, slug, id);
  const appts = await appointmentsOf(db, staff);
  const isPending = (a: AppointmentRow) =>
    staff.role === 'PHARMACIST'
      ? a.deliveryStatus === 'PENDING'
      : a.doctorId !== null && a.caseStatus === 'PENDING';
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

export async function staffPatients(
  db: JubicareDb,
  auth: AuthContext,
  slug: StaffRoleSlug,
  id: number,
  f: StaffPatientsFilter,
): Promise<StaffPatientRow[]> {
  const staff = await staffOfRole(db, auth, slug, id);
  const lk = await Lookups.load(db);
  let appts = await appointmentsOf(db, staff);
  if (f.pending)
    appts = appts.filter((a) =>
      staff.role === 'PHARMACIST'
        ? a.deliveryStatus === 'PENDING'
        : a.doctorId !== null && a.caseStatus === 'PENDING',
    );
  const counsellorPatients =
    staff.role === 'COUNSELLOR' && !f.pending
      ? await db.patients.where('registeredBy').equals(staff.id).toArray()
      : null;
  const rowsSource = f.pending ? appts : null;
  const latest = latestByPatient(appts);
  const patientIds = counsellorPatients
    ? counsellorPatients.map((p) => p.id)
    : rowsSource
      ? rowsSource.map((a) => a.patientId)
      : [...latest.keys()];
  const patients = new Map(
    (await db.patients.bulkGet([...new Set(patientIds)]))
      .filter((p): p is PatientRow => !!p)
      .map((p) => [p.id, p]),
  );
  const pairs: [PatientRow, AppointmentRow | undefined][] = rowsSource
    ? rowsSource.map((a) => [patients.get(a.patientId) as PatientRow, a])
    : [...patients.values()].map((p) => [p, latest.get(p.id)]);
  const joins = await loadClinicalJoins(
    db,
    pairs.flatMap(([, a]) => (a ? [a.id] : [])),
  );
  return pairs
    .filter(
      ([p]) =>
        (!f.stateId || p.stateId === toId(f.stateId)) &&
        (!f.districtId || p.districtId === toId(f.districtId)) &&
        matchesQuery(f.q, p.name, p.contactNo, p.uniqueCode),
    )
    .sort(([pa, aa], [pb, ab]) =>
      (ab?.appointmentDate ?? pb.createdAt).localeCompare(aa?.appointmentDate ?? pa.createdAt),
    )
    .map(([p, a]) => ({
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
    }));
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
