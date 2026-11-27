/**
 * Seed: appointments/cases with symptoms, diseases and prescriptions. Counts per area follow
 * the plan in `SeedArea` and are consistent with the state machine (01 §3.1).
 */
import type { CaseStatus, DeliveryStatus } from '@contracts/enums';
import type { AppointmentRow, PatientRow } from '../db-types';
import { geoOf } from '../services/geo';
import { SEED_PARTNER_ID } from './build-masters';
import type { SeedArea, SeedContext } from './context';

type Kind = 'delivered' | 'notRequired' | 'deliveryPending' | 'pending' | 'notAssigned';

const UNIT_DOSE_FORMS =
  /^(Syrup|Oint|Cream|Gel|Drops|Lotion|Inhaler|Spray|Shampoo|Powder|Gargle|Sachet|Crepe|Cotton)/;
/** Medicines most prescribed in the seed (so stock movements are visible on PH-04). */
export const COMMON_MEDICINE_COUNT = 60;

function vitals(
  ctx: SeedContext,
): Pick<
  AppointmentRow,
  'bpLow' | 'bpHigh' | 'sugarMgdl' | 'temperatureF' | 'spo2' | 'pulseBpm' | 'hemoglobin'
> {
  const r = ctx.rng;
  const bpLow = r.int(62, 98);
  return {
    bpLow: r.chance(0.75) ? bpLow : null,
    bpHigh: null,
    sugarMgdl: r.chance(0.5) ? r.int(78, 260) : null,
    temperatureF: r.chance(0.6) ? Math.round((97 + r.next() * 5) * 10) / 10 : null,
    spo2: r.chance(0.6) ? r.int(92, 99) : null,
    pulseBpm: r.chance(0.6) ? r.int(62, 112) : null,
    hemoglobin: r.chance(0.3) ? Math.round((8 + r.next() * 7) * 10) / 10 : null,
  };
}

function dateFor(ctx: SeedContext, kind: Kind): string {
  if (kind === 'pending') return ctx.daysAgo(ctx.rng.chance(0.25) ? 0 : ctx.rng.int(1, 9));
  if (kind === 'notAssigned') return ctx.daysAgo(ctx.rng.int(0, 1));
  return ctx.daysAgo(ctx.rng.dayOffset(0.35));
}

function statusesFor(kind: Kind): { caseStatus: CaseStatus; deliveryStatus: DeliveryStatus } {
  switch (kind) {
    case 'delivered':
      return { caseStatus: 'ATTENDED', deliveryStatus: 'DELIVERED' };
    case 'notRequired':
      return { caseStatus: 'ATTENDED', deliveryStatus: 'NOT_REQUIRED' };
    case 'deliveryPending':
      return { caseStatus: 'ATTENDED', deliveryStatus: 'PENDING' };
    default:
      return { caseStatus: 'PENDING', deliveryStatus: 'NONE' };
  }
}

/** Optional intake fields of a seeded booking (fees, remarks, flags). */
function intakeFields(
  ctx: SeedContext,
): Pick<
  AppointmentRow,
  | 'sendPrescription'
  | 'takingMedication'
  | 'feeType'
  | 'paidAmount'
  | 'previousPrescriptionId'
  | 'patientRemarks'
> {
  const paid = ctx.rng.chance(0.3);
  return {
    sendPrescription: ctx.rng.chance(0.4),
    takingMedication: ctx.rng.chance(0.3),
    feeType: paid ? 'PAID' : 'FREE',
    paidAmount: paid ? ctx.rng.pick([20, 50, 100]) : null,
    previousPrescriptionId: null,
    patientRemarks: ctx.rng.chance(0.2) ? 'Follow-up visit' : null,
  };
}

/** Case outcome timestamps and remarks for the appointment kind. */
function outcomeFields(
  ctx: SeedContext,
  kind: Kind,
  date: string,
): Pick<
  AppointmentRow,
  'caseStatus' | 'deliveryStatus' | 'attendedAt' | 'doctorRemarks' | 'deliveredAt'
> {
  const isAttended = kind === 'delivered' || kind === 'notRequired' || kind === 'deliveryPending';
  const attendedAt = isAttended ? ctx.timestampOn(date, 1) : null;
  return {
    ...statusesFor(kind),
    attendedAt,
    doctorRemarks: isAttended
      ? ctx.rng.pick(['Review after 7 days', 'Plenty of fluids, rest', 'Continue medicines', null])
      : null,
    deliveredAt:
      kind === 'delivered' && attendedAt
        ? new Date(Date.parse(attendedAt) + 3_600_000).toISOString()
        : null,
  };
}

function makeAppointment(
  ctx: SeedContext,
  area: SeedArea,
  patient: PatientRow,
  kind: Kind,
): AppointmentRow {
  const date = dateFor(ctx, kind);
  const createdAt = ctx.timestampOn(date);
  const v = vitals(ctx);
  const outcome = outcomeFields(ctx, kind, date);
  return {
    id: ctx.nextId('appointments'),
    partnerId: SEED_PARTNER_ID,
    patientId: patient.id,
    ...geoOf(patient),
    appointmentDate: date,
    counsellorId: area.counsellor.id,
    doctorId: kind === 'notAssigned' ? null : area.doctor.id,
    pharmacistId: kind === 'delivered' ? area.pharmacist.id : null,
    ...v,
    bpHigh: v.bpLow === null ? null : v.bpLow + ctx.rng.int(30, 60),
    ...intakeFields(ctx),
    ...outcome,
    createdAt,
    updatedAt: outcome.attendedAt ?? createdAt,
  };
}

function addClinicalDetails(ctx: SeedContext, appt: AppointmentRow, kind: Kind): void {
  for (const s of ctx.rng.sample(ctx.tables.symptoms, ctx.rng.int(1, 3))) {
    ctx.tables.appointmentSymptoms.push({ appointmentId: appt.id, symptomId: s.id });
  }
  if (appt.caseStatus !== 'ATTENDED') return;
  for (const d of ctx.rng.sample(ctx.tables.diseases, ctx.rng.int(1, 3))) {
    ctx.tables.appointmentDiseases.push({ appointmentId: appt.id, diseaseId: d.id });
  }
  if (kind === 'notRequired') return;
  const common = ctx.tables.medicines.slice(0, COMMON_MEDICINE_COUNT);
  for (const m of ctx.rng.sample(common, ctx.rng.int(1, 4))) {
    const quantity = UNIT_DOSE_FORMS.test(m.name)
      ? ctx.rng.int(1, 2)
      : ctx.rng.pick([5, 10, 10, 15, 20, 30]);
    ctx.tables.prescriptionItems.push({
      id: ctx.nextId('prescriptionItems'),
      appointmentId: appt.id,
      medicineId: m.id,
      quantity,
    });
  }
}

function kindsForPlan(area: SeedArea): Kind[] {
  const p = area.plan;
  const deliveryPending = p.attended - p.delivered - p.notRequired;
  return [
    ...Array<Kind>(p.delivered).fill('delivered'),
    ...Array<Kind>(p.notRequired).fill('notRequired'),
    ...Array<Kind>(deliveryPending).fill('deliveryPending'),
    ...Array<Kind>(p.pending).fill('pending'),
    ...Array<Kind>(p.notAssigned).fill('notAssigned'),
  ];
}

export function buildAppointments(ctx: SeedContext): void {
  for (const area of ctx.areas) {
    const patients = ctx.areaPatients.get(area.key) ?? [];
    for (const kind of kindsForPlan(area)) {
      const appt = makeAppointment(ctx, area, ctx.rng.pick(patients), kind);
      ctx.tables.appointments.push(appt);
      addClinicalDetails(ctx, appt, kind);
    }
  }
  anchorRegistrationDates(ctx);
}

/** Patients (and families) are registered just before their first appointment. */
function anchorRegistrationDates(ctx: SeedContext): void {
  const firstVisit = new Map<number, string>();
  for (const a of ctx.tables.appointments) {
    const prev = firstVisit.get(a.patientId);
    if (!prev || a.createdAt < prev) firstVisit.set(a.patientId, a.createdAt);
  }
  for (const p of ctx.tables.patients) {
    const first = firstVisit.get(p.id);
    if (first) p.createdAt = p.updatedAt = new Date(Date.parse(first) - 15 * 60_000).toISOString();
  }
  const byId = new Map(ctx.tables.patients.map((p) => [p.id, p]));
  for (const f of ctx.tables.families) {
    const head = ctx.tables.patients.find((p) => p.familyId === f.id && p.memberNo === 1);
    if (head) f.createdAt = byId.get(head.id)?.createdAt ?? f.createdAt;
  }
}
