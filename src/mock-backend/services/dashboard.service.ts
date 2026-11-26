/** Admin dashboard (04 §8, AD-01): KPI tiles, today's snapshot and chart aggregates. */
import { AGE_BANDS } from '@contracts/constants';
import { CALL_OUTCOMES, GENDERS, TRIMESTERS, type ChartKey } from '@contracts/enums';
import { CALL_OUTCOME_LABELS, GENDER_LABELS, TRIMESTER_LABELS } from '@contracts/options';
import type {
  ChartData,
  ChartResponse,
  DashboardQuery,
  DashboardSummary,
} from '@contracts/schemas/insights';
import type { JubicareDb } from '../db';
import type { AppointmentRow, PatientRow } from '../db-types';
import { addDays, isWithin } from '../lib/dates';
import { toId } from '../lib/text';
import type { AuthContext } from './auth-context';
import { Lookups } from './lookups';
import { latestCallOutcome } from './pregnant.service';
import { ageBandLabel, effectiveAge } from './rules/age-rules';

type Geo = { stateId: number; districtId: number; blockId?: number | null };
const inGeo = (q: DashboardQuery) => (r: Geo) =>
  (!q.stateId || r.stateId === toId(q.stateId)) &&
  (!q.districtId || r.districtId === toId(q.districtId)) &&
  (!q.blockId || r.blockId === toId(q.blockId));

async function scopedAppointments(
  db: JubicareDb,
  auth: AuthContext,
  q: DashboardQuery,
): Promise<AppointmentRow[]> {
  return (await db.appointments.where('partnerId').equals(auth.partner.id).toArray()).filter(
    (a) => inGeo(q)(a) && isWithin(a.appointmentDate, q.fromDate, q.toDate),
  );
}

async function pregnantInScope(db: JubicareDb, auth: AuthContext, q: DashboardQuery) {
  const records = (
    await db.pregnantRecords.where('partnerId').equals(auth.partner.id).toArray()
  ).filter((r) => r.isActive && isWithin(r.createdAt.slice(0, 10), q.fromDate, q.toDate));
  const patients = new Map(
    (await db.patients.bulkGet(records.map((r) => r.patientId)))
      .filter((p): p is PatientRow => !!p)
      .map((p) => [p.id, p]),
  );
  return records.filter((r) => {
    const p = patients.get(r.patientId);
    return p && inGeo(q)(p);
  });
}

/** RULE: MMU = active counsellors in the filtered geography [A-03]; Appointments, Camp Activity and Pregnant Women respect the date range. */
export async function dashboardSummary(
  db: JubicareDb,
  auth: AuthContext,
  q: DashboardQuery,
): Promise<DashboardSummary> {
  const lk = await Lookups.load(db);
  const staff = [...lk.staff.values()].filter(
    (s) => s.partnerId === auth.partner.id && s.status === 'ACTIVE' && inGeo(q)(s),
  );
  const appts = await scopedAppointments(db, auth, q);
  const today = await scopedAppointments(db, auth, {
    ...q,
    fromDate: auth.today,
    toDate: auth.today,
  });
  const activities = (await db.activities.where('status').equals('SUBMITTED').toArray()).filter(
    (a) =>
      a.partnerId === auth.partner.id &&
      inGeo(q)(a) &&
      isWithin(a.activityDate, q.fromDate, q.toDate),
  );
  const districts = [...lk.districts.values()].filter(
    (d) =>
      (!q.stateId || d.stateId === toId(q.stateId)) &&
      (!q.districtId || d.id === toId(q.districtId)),
  );
  return {
    states: q.stateId ? 1 : lk.states.size,
    districts: districts.length,
    mmu: staff.filter((s) => s.role === 'COUNSELLOR').length,
    doctors: staff.filter((s) => s.role === 'DOCTOR').length,
    appointments: appts.length,
    campActivities: activities.length,
    pregnantWomen: (await pregnantInScope(db, auth, q)).length,
    snapshot: {
      locations: new Set(today.map((a) => a.villageId)).size,
      doctors: new Set(today.flatMap((a) => (a.doctorId ? [a.doctorId] : []))).size,
      patients: today.length,
      lastUpdated: new Date().toISOString(),
    },
  };
}

const counts = <T extends string>(keys: readonly T[], values: T[]): number[] =>
  keys.map((k) => values.filter((v) => v === k).length);
const topN = (map: Map<string, number>, n: number): [string, number][] =>
  [...map].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n);
const tally = (names: string[]): Map<string, number> =>
  names.reduce((m, n) => m.set(n, (m.get(n) ?? 0) + 1), new Map<string, number>());
const single = (labels: string[], data: number[], name = 'Count'): ChartData => ({
  total: data.reduce((s, n) => s + n, 0),
  labels,
  series: [{ name, data }],
});

export async function dashboardChart(
  db: JubicareDb,
  auth: AuthContext,
  key: ChartKey,
  q: DashboardQuery,
): Promise<ChartResponse> {
  const lk = await Lookups.load(db);
  if (key.startsWith('pregnant')) return pregnantChart(db, auth, key, q);
  const appts =
    key === 'last-7-days'
      ? await scopedAppointments(db, auth, {
          ...q,
          fromDate: addDays(q.toDate ?? auth.today, -6),
          toDate: q.toDate ?? auth.today,
        })
      : await scopedAppointments(db, auth, q);
  const patients = new Map(
    (await db.patients.bulkGet([...new Set(appts.map((a) => a.patientId))]))
      .filter((p): p is PatientRow => !!p)
      .map((p) => [p.id, p]),
  );
  const genderOf = (a: AppointmentRow) => patients.get(a.patientId)?.gender ?? 'OTHER';
  switch (key) {
    case 'gender':
      return single(
        GENDERS.map((g) => GENDER_LABELS[g]),
        counts(
          GENDERS,
          [...patients.values()].map((p) => p.gender),
        ),
        'Patients',
      );
    case 'age': {
      const bands = AGE_BANDS.map((b) => b.label);
      const band = (p: PatientRow) => ageBandLabel(effectiveAge(p, auth.today) ?? 0);
      const series = GENDERS.map((g) => ({
        name: GENDER_LABELS[g],
        data: counts(bands, [...patients.values()].filter((p) => p.gender === g).map(band)),
      }));
      return { total: patients.size, labels: bands, series };
    }
    case 'location': {
      const rows = topN(tally(appts.map((a) => lk.villageName(a.villageId))), 15).map(
        ([location, count]) => ({ location, count }),
      );
      return { total: appts.length, rows };
    }
    case 'disease': {
      const ids = (
        await db.appointmentDiseases
          .where('appointmentId')
          .anyOf(appts.map((a) => a.id))
          .toArray()
      ).map((r) => lk.diseaseName(r.diseaseId));
      const top = topN(tally(ids), 10);
      return single(
        top.map(([n]) => n),
        top.map(([, c]) => c),
        'Cases',
      );
    }
    case 'doctor': {
      const top = topN(
        tally(appts.flatMap((a) => (a.doctorId ? [lk.staffName(a.doctorId) ?? ''] : []))),
        10,
      );
      return single(
        top.map(([n]) => n),
        top.map(([, c]) => c),
        'Appointments',
      );
    }
    default: {
      const end = q.toDate ?? auth.today;
      const days = Array.from({ length: 7 }, (_, i) => addDays(end, i - 6));
      const series = (['MALE', 'FEMALE'] as const).map((g) => ({
        name: GENDER_LABELS[g],
        data: days.map(
          (d) => appts.filter((a) => a.appointmentDate === d && genderOf(a) === g).length,
        ),
      }));
      return { total: appts.length, labels: days, series };
    }
  }
}

async function pregnantChart(
  db: JubicareDb,
  auth: AuthContext,
  key: ChartKey,
  q: DashboardQuery,
): Promise<ChartData> {
  const records = await pregnantInScope(db, auth, q);
  if (key === 'pregnant') return single(['Pregnant Women'], [records.length], 'Women');
  if (key === 'pregnant-trimester')
    return single(
      TRIMESTERS.map((t) => TRIMESTER_LABELS[t]),
      counts(
        TRIMESTERS,
        records.map((r) => r.trimester),
      ),
      'Women',
    );
  const calls = await db.pregnantCalls
    .where('recordId')
    .anyOf(records.map((r) => r.id))
    .toArray();
  const outcomes = records.map((r) => latestCallOutcome(calls.filter((c) => c.recordId === r.id)));
  return single(
    CALL_OUTCOMES.map((c) => CALL_OUTCOME_LABELS[c]),
    counts(CALL_OUTCOMES, outcomes),
    'Women',
  );
}
