/** Pregnant women list (AD-16): read-only, built on the shared patient row mapper. */
import type { PregnantListQuery, PregnantRow } from '@contracts/schemas/field-ops';
import type { JubicareDb } from '../db';
import type { PatientRow, PregnantCallRow } from '../db-types';
import { matchesQuery, toId, toStr } from '../lib/text';
import type { AuthContext } from './auth-context';
import { loadPatientRowContext, toPatientRowDto } from './patient-mappers';

/** RULE: Call status = outcome of the latest call for the record (NOT_CALLED when none). */
export function latestCallOutcome(calls: readonly PregnantCallRow[]): PregnantCallRow['outcome'] {
  const last = [...calls].sort((a, b) => a.calledAt.localeCompare(b.calledAt)).pop();
  return last?.outcome ?? 'NOT_CALLED';
}

export async function listPregnant(
  db: JubicareDb,
  auth: AuthContext,
  q: PregnantListQuery,
): Promise<PregnantRow[]> {
  const records = (
    await db.pregnantRecords.where('partnerId').equals(auth.partner.id).toArray()
  ).filter((r) => r.isActive);
  const patients = (await db.patients.bulkGet(records.map((r) => r.patientId))).filter(
    (p): p is PatientRow => !!p,
  );
  const byId = new Map(patients.map((p) => [p.id, p]));
  const [ctx, calls] = await Promise.all([
    loadPatientRowContext(db, auth, patients),
    db.pregnantCalls
      .where('recordId')
      .anyOf(records.map((r) => r.id))
      .toArray(),
  ]);
  return records
    .flatMap((r): PregnantRow[] => {
      const p = byId.get(r.patientId);
      if (
        !p ||
        (q.stateId && p.stateId !== toId(q.stateId)) ||
        (q.districtId && p.districtId !== toId(q.districtId)) ||
        !matchesQuery(q.q, p.name, p.contactNo)
      )
        return [];
      const row = toPatientRowDto(p, ctx);
      return [
        {
          id: toStr(r.id),
          patientId: row.id,
          displayId: row.displayId,
          name: row.name,
          gender: row.gender,
          appointmentDate: row.latestAppointmentDate,
          address: [row.villageName, row.blockName, row.districtName, row.stateName].join(', '),
          symptoms: row.symptoms,
          diseases: row.diseases,
          medicines: row.medicines,
          contactNo: row.contactNo,
          addedBy: row.addedBy,
          trimester: r.trimester,
          callStatus: latestCallOutcome(calls.filter((c) => c.recordId === r.id)),
          createdAt: r.createdAt,
        },
      ];
    })
    .sort((a, b) => (b.appointmentDate ?? '').localeCompare(a.appointmentDate ?? ''));
}
