/** Dashboard chart aggregates by key (04 §8): one small builder per chart. */
import { AGE_BANDS } from '@contracts/constants';
import { CALL_OUTCOMES, GENDERS, TRIMESTERS, type ChartKey } from '@contracts/enums';
import { CALL_OUTCOME_LABELS, GENDER_LABELS, TRIMESTER_LABELS } from '@contracts/options';
import type { ChartData, ChartResponse, DashboardQuery } from '@contracts/schemas/insights';
import type { JubicareDb } from '../db';
import type { AppointmentRow, PatientRow } from '../db-types';
import { addDays } from '../lib/dates';
import type { AuthContext } from './auth-context';
import { patientsOf, pregnantInScope, scopedAppointments } from './dashboard-scope';
import { Lookups } from './lookups';
import { latestCallOutcome } from './pregnant.service';
import { ageBandLabel, effectiveAge } from './rules/age-rules';

interface ChartInput {
  readonly db: JubicareDb;
  readonly auth: AuthContext;
  readonly q: DashboardQuery;
  readonly lk: Lookups;
  readonly appts: AppointmentRow[];
  readonly patients: Map<number, PatientRow>;
}

const counts = <T extends string>(keys: readonly T[], values: T[]): number[] =>
  keys.map((k) => values.filter((v) => v === k).length);
const tally = (names: string[]) =>
  names.reduce((m, n) => m.set(n, (m.get(n) ?? 0) + 1), new Map<string, number>());
const topN = (m: Map<string, number>, n: number) =>
  [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n);
const single = (labels: string[], data: number[], name: string): ChartData => ({
  total: data.reduce((s, n) => s + n, 0),
  labels,
  series: [{ name, data }],
});
const ranked = (m: Map<string, number>, name: string): ChartData => {
  const top = topN(m, 10);
  return single(
    top.map(([n]) => n),
    top.map(([, c]) => c),
    name,
  );
};

const gender = ({ patients }: ChartInput): ChartData =>
  single(
    GENDERS.map((g) => GENDER_LABELS[g]),
    counts(
      GENDERS,
      [...patients.values()].map((p) => p.gender),
    ),
    'Patients',
  );

function age({ patients, auth }: ChartInput): ChartData {
  const bands = AGE_BANDS.map((b) => b.label);
  const band = (p: PatientRow) => ageBandLabel(effectiveAge(p, auth.today) ?? 0);
  const series = GENDERS.map((g) => ({
    name: GENDER_LABELS[g],
    data: counts(bands, [...patients.values()].filter((p) => p.gender === g).map(band)),
  }));
  return { total: patients.size, labels: bands, series };
}

const location = ({ appts, lk }: ChartInput): ChartResponse => ({
  total: appts.length,
  rows: topN(tally(appts.map((a) => lk.villageName(a.villageId))), 15).map(([loc, count]) => ({
    location: loc,
    count,
  })),
});

async function disease({ db, appts, lk }: ChartInput): Promise<ChartData> {
  const rows = await db.appointmentDiseases
    .where('appointmentId')
    .anyOf(appts.map((a) => a.id))
    .toArray();
  return ranked(tally(rows.map((r) => lk.diseaseName(r.diseaseId))), 'Cases');
}

const doctor = ({ appts, lk }: ChartInput): ChartData =>
  ranked(
    tally(appts.flatMap((a) => (a.doctorId ? [lk.staffName(a.doctorId) ?? ''] : []))),
    'Appointments',
  );

/** RULE: Last 7 days ends at `toDate` (or today); grouped Male/Female appointment counts per date. */
function lastSevenDays({ appts, patients, auth, q }: ChartInput): ChartData {
  const end = q.toDate ?? auth.today;
  const days = Array.from({ length: 7 }, (_, i) => addDays(end, i - 6));
  const genderOf = (a: AppointmentRow) => patients.get(a.patientId)?.gender;
  const series = (['MALE', 'FEMALE'] as const).map((g) => ({
    name: GENDER_LABELS[g],
    data: days.map((d) => appts.filter((a) => a.appointmentDate === d && genderOf(a) === g).length),
  }));
  return { total: appts.length, labels: days, series };
}

async function pregnantChart({ db, auth, q }: ChartInput, key: ChartKey): Promise<ChartData> {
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

const BUILDERS: Partial<
  Record<ChartKey, (input: ChartInput) => ChartResponse | Promise<ChartResponse>>
> = {
  gender,
  age,
  location,
  disease,
  doctor,
  'last-7-days': lastSevenDays,
};

export async function dashboardChart(
  db: JubicareDb,
  auth: AuthContext,
  key: ChartKey,
  q: DashboardQuery,
): Promise<ChartResponse> {
  const range =
    key === 'last-7-days'
      ? { ...q, fromDate: addDays(q.toDate ?? auth.today, -6), toDate: q.toDate ?? auth.today }
      : q;
  const [lk, appts] = await Promise.all([Lookups.load(db), scopedAppointments(db, auth, range)]);
  const input: ChartInput = {
    db,
    auth,
    q,
    lk,
    appts,
    patients: await patientsOf(
      db,
      appts.map((a) => a.patientId),
    ),
  };
  const builder = BUILDERS[key];
  return builder ? builder(input) : pregnantChart(input, key);
}
