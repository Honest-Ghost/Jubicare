/** Dispensing & stock (04 §6, PH-02…PH-04, CO-15). */
import type {
  DeliverResult,
  DispensingListQuery,
  DispensingRow,
  DispensingSummary,
  StockRow,
  StockWarning,
} from '@contracts/schemas/supply';
import type { ListQuery } from '@contracts/schemas/common';
import type { JubicareDb } from '../db';
import type { AppointmentRow, MedicineStockRow, PatientRow } from '../db-types';
import { addDays, isoDateInIst } from '../lib/dates';
import { must, notFound } from '../lib/errors';
import { matchesQuery, toStr } from '../lib/text';
import { inScope, requireStaff, type AuthContext } from './auth-context';
import { Lookups } from './lookups';
import { appointmentsInScope, loadClinicalJoins } from './queries';
import { assertDeliverable } from './rules/case-rules';
import { applyDelivery } from './rules/stock-rules';
import { effectiveAge } from './rules/age-rules';

const diagnosisOf = (ids: readonly number[] | undefined, lk: Lookups): string | null =>
  (ids ?? []).map((d) => lk.diseaseName(d)).join(', ') || null;

const isDispensable = (a: AppointmentRow) =>
  a.deliveryStatus === 'PENDING' || a.deliveryStatus === 'DELIVERED';

/** RULE: Medicine to be Delivered = cases in scope with deliveryStatus PENDING (01 §3.2). */
export async function dispensingSummary(
  db: JubicareDb,
  auth: AuthContext,
): Promise<DispensingSummary> {
  const rows = await appointmentsInScope(db, auth);
  return {
    delivered: rows.filter((a) => a.deliveryStatus === 'DELIVERED').length,
    pending: rows.filter((a) => a.deliveryStatus === 'PENDING').length,
  };
}

export async function listDispensing(
  db: JubicareDb,
  auth: AuthContext,
  q: DispensingListQuery,
): Promise<DispensingRow[]> {
  const rows = (await appointmentsInScope(db, auth))
    .filter((a) => isDispensable(a) && (!q.status || a.deliveryStatus === q.status))
    .sort(
      (a, b) =>
        (b.deliveredAt ?? b.appointmentDate).localeCompare(a.deliveredAt ?? a.appointmentDate) ||
        b.id - a.id,
    );
  const [lk, patients, joins] = await Promise.all([
    Lookups.load(db),
    db.patients.bulkGet(rows.map((a) => a.patientId)),
    loadClinicalJoins(
      db,
      rows.map((a) => a.id),
    ),
  ]);
  return rows
    .map((a, i): DispensingRow => {
      const p = patients[i] as PatientRow;
      return {
        caseId: toStr(a.id),
        patientId: toStr(p.id),
        patientName: p.name,
        gender: p.gender,
        ageYears: effectiveAge(p, auth.today),
        villageName: lk.villageName(a.villageId),
        appointmentDate: a.appointmentDate,
        doctorName: lk.staffName(a.doctorId),
        lineCount: joins.prescription.get(a.id)?.length ?? 0,
        diagnosis: diagnosisOf(joins.diseaseIds.get(a.id), lk),
        deliveryStatus: a.deliveryStatus,
        deliveredAt: a.deliveredAt,
      };
    })
    .filter((r) => matchesQuery(q.q, r.patientName));
}

/** Decrements the pharmacist's own stock for each prescription line; returns shortfall warnings. */
async function decrementStock(
  db: JubicareDb,
  pharmacistId: number,
  caseId: number,
  lk: Lookups,
  now: string,
): Promise<StockWarning[]> {
  const warnings: StockWarning[] = [];
  for (const line of await db.prescriptionItems.where('appointmentId').equals(caseId).toArray()) {
    const stock = await db.medicineStock
      .where('[pharmacistId+medicineId]')
      .equals([pharmacistId, line.medicineId])
      .first();
    if (!stock) continue;
    const move = applyDelivery(stock.quantity, line.quantity);
    if (move.shortfall > 0) {
      warnings.push({
        medicineId: toStr(line.medicineId),
        medicineName: lk.medicineName(line.medicineId),
        requested: line.quantity,
        available: stock.quantity,
      });
    }
    await db.medicineStock.update(stock.id, { quantity: move.newQuantity, updatedAt: now });
  }
  return warnings;
}

/**
 * RULE: Delivery (pharmacist, case in village access, delivery PENDING) sets DELIVERED,
 * pharmacistId and deliveredAt, and decrements own stock per line (floor 0, warn on shortfall)
 * in one transaction. A repeated call returns INVALID_STATE.
 */
export async function deliver(
  db: JubicareDb,
  auth: AuthContext,
  caseId: number,
): Promise<DeliverResult> {
  const pharmacist = requireStaff(auth);
  const lk = await Lookups.load(db);
  const now = new Date().toISOString();
  const warnings = await db.transaction(
    'rw',
    db.appointments,
    db.prescriptionItems,
    db.medicineStock,
    async () => {
      const appt = await db.appointments.get(caseId);
      if (!appt || appt.partnerId !== auth.partner.id || !inScope(auth, appt.villageId))
        throw notFound('Case');
      assertDeliverable(appt);
      const found = await decrementStock(db, pharmacist.id, caseId, lk, now);
      await db.appointments.update(caseId, {
        deliveryStatus: 'DELIVERED',
        deliveredAt: now,
        pharmacistId: pharmacist.id,
        updatedAt: now,
      });
      return found;
    },
  );
  return {
    caseId: toStr(caseId),
    deliveryStatus: 'DELIVERED',
    deliveredAt: now,
    stockWarnings: warnings,
  };
}

function toStockDto(medicineId: number, row: MedicineStockRow | undefined, lk: Lookups): StockRow {
  return {
    medicineId: toStr(medicineId),
    medicineName: lk.medicineName(medicineId),
    quantity: row?.quantity ?? 0,
    updatedAt: row?.updatedAt ?? null,
  };
}

/** Own stock including medicines with no row yet (quantity 0); rows with stock first. */
export async function listStock(
  db: JubicareDb,
  auth: AuthContext,
  q: ListQuery,
): Promise<StockRow[]> {
  const pharmacist = requireStaff(auth);
  const [lk, rows] = await Promise.all([
    Lookups.load(db),
    db.medicineStock.where('pharmacistId').equals(pharmacist.id).toArray(),
  ]);
  const byMedicine = new Map(rows.map((r) => [r.medicineId, r]));
  return [...lk.medicines.values()]
    .filter((m) => matchesQuery(q.q, m.name))
    .sort(
      (a, b) =>
        Number(byMedicine.has(b.id)) - Number(byMedicine.has(a.id)) || a.name.localeCompare(b.name),
    )
    .map((m) => toStockDto(m.id, byMedicine.get(m.id), lk));
}

/** RULE: The pharmacist sets an absolute quantity (≥ 0) for one medicine (upsert). */
export async function setStock(
  db: JubicareDb,
  auth: AuthContext,
  medicineId: number,
  quantity: number,
): Promise<StockRow> {
  const pharmacist = requireStaff(auth);
  must(await db.medicines.get(medicineId), 'Medicine');
  const now = new Date().toISOString();
  const existing = await db.medicineStock
    .where('[pharmacistId+medicineId]')
    .equals([pharmacist.id, medicineId])
    .first();
  if (existing) await db.medicineStock.update(existing.id, { quantity, updatedAt: now });
  else
    await db.medicineStock.add({
      pharmacistId: pharmacist.id,
      medicineId,
      quantity,
      updatedAt: now,
    });
  const row = await db.medicineStock
    .where('[pharmacistId+medicineId]')
    .equals([pharmacist.id, medicineId])
    .first();
  return toStockDto(medicineId, row, await Lookups.load(db));
}

/** Old-app home counters: deliveries in scope today and over the last 7 days (incl. today). */
export async function deliveredCounts(
  db: JubicareDb,
  auth: AuthContext,
): Promise<{ today: number; past7Days: number }> {
  const weekFrom = addDays(auth.today, -6);
  let today = 0;
  let past7Days = 0;
  for (const a of await appointmentsInScope(db, auth)) {
    if (a.deliveryStatus !== 'DELIVERED' || !a.deliveredAt) continue;
    const day = isoDateInIst(new Date(a.deliveredAt));
    if (day >= weekFrom && day <= auth.today) past7Days++;
    if (day === auth.today) today++;
  }
  return { today, past7Days };
}
