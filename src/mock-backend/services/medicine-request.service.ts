/** Medicine requests (04 §6, AD-17, PH-05): create, list with tab counts, transitions, revert. */
import type { MedicineRequestStatus } from '@contracts/enums';
import type {
  MedicineRequestCounts,
  MedicineRequestCreate,
  MedicineRequestDetail,
  MedicineRequestListQuery,
  MedicineRequestRow as RequestDto,
} from '@contracts/schemas/supply';
import type { JubicareDb } from '../db';
import type { MedicineRequestItemRow, MedicineRequestRow } from '../db-types';
import { must, notFound } from '../lib/errors';
import { matchesQuery, toId, toStr } from '../lib/text';
import { requireStaff, type AuthContext } from './auth-context';
import { Lookups } from './lookups';
import { medicineRequestCode } from './rules/codes';
import { assertTransitionAllowed, revertTarget } from './rules/medicine-request-rules';

async function visibleRequests(db: JubicareDb, auth: AuthContext): Promise<MedicineRequestRow[]> {
  const rows = await db.medicineRequests.where('partnerId').equals(auth.partner.id).toArray();
  return auth.user.role === 'PHARMACIST'
    ? rows.filter((r) => r.requestedBy === auth.user.id)
    : rows;
}

async function requesterNames(db: JubicareDb): Promise<Map<number, string>> {
  const staff = await db.staffProfiles.toArray();
  return new Map(staff.map((s) => [s.userId, s.fullName]));
}

async function toDtos(db: JubicareDb, rows: MedicineRequestRow[]): Promise<RequestDto[]> {
  const [lk, names, items] = await Promise.all([
    Lookups.load(db),
    requesterNames(db),
    db.medicineRequestItems
      .where('requestId')
      .anyOf(rows.map((r) => r.id))
      .toArray(),
  ]);
  return rows.map((r) => ({
    id: toStr(r.id),
    code: r.code,
    requestedByName: names.get(r.requestedBy) ?? 'Admin',
    stateName: lk.stateName(r.stateId),
    districtName: lk.districtName(r.districtId),
    requestedAt: r.requestedAt,
    status: r.status,
    itemCount: items.filter((i) => i.requestId === r.id).length,
  }));
}

/** Counts per status for the AD-17 tabs (filters except status apply). */
export async function listRequests(
  db: JubicareDb,
  auth: AuthContext,
  q: MedicineRequestListQuery,
): Promise<{ rows: RequestDto[]; counts: MedicineRequestCounts }> {
  const base = (await visibleRequests(db, auth)).filter(
    (r) =>
      (!q.stateId || r.stateId === toId(q.stateId)) &&
      (!q.districtId || r.districtId === toId(q.districtId)),
  );
  const dtos = (
    await toDtos(
      db,
      base.sort((a, b) => b.requestedAt.localeCompare(a.requestedAt) || b.id - a.id),
    )
  ).filter((d) => matchesQuery(q.q, d.code, d.requestedByName));
  const count = (s: MedicineRequestStatus) => dtos.filter((d) => d.status === s).length;
  return {
    rows: dtos.filter((d) => !q.status || d.status === q.status),
    counts: {
      requested: count('REQUESTED'),
      dispatched: count('DISPATCHED'),
      delivered: count('DELIVERED'),
    },
  };
}

export async function requestDetail(
  db: JubicareDb,
  auth: AuthContext,
  id: number,
): Promise<MedicineRequestDetail> {
  const row = (await visibleRequests(db, auth)).find((r) => r.id === id);
  if (!row) throw notFound('Request');
  const [[dto], lk, names, items, history] = await Promise.all([
    toDtos(db, [row]),
    Lookups.load(db),
    requesterNames(db),
    db.medicineRequestItems.where('requestId').equals(id).toArray(),
    db.medicineRequestHistory.where('requestId').equals(id).sortBy('id'),
  ]);
  return {
    ...(dto as RequestDto),
    dispatchedAt: row.dispatchedAt,
    deliveredAt: row.deliveredAt,
    items: items.map((i) => ({
      medicineId: i.medicineId === null ? null : toStr(i.medicineId),
      medicineName:
        i.medicineId === null ? (i.customMedicineName ?? '') : lk.medicineName(i.medicineId),
      quantity: i.quantity,
      dosageForm: i.dosageForm ?? null,
      dosageMg: i.dosageMg ?? null,
    })),
    history: history.map((h) => ({
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      changedByName: names.get(h.changedBy) ?? 'Admin',
      changedAt: h.changedAt,
    })),
  };
}

function toItemRow(
  requestId: number,
  i: MedicineRequestCreate['items'][number],
): Omit<MedicineRequestItemRow, 'id'> {
  return {
    requestId,
    medicineId: i.medicineId ? toId(i.medicineId) : null,
    customMedicineName: i.medicineId ? null : (i.medicineName ?? '').trim(),
    quantity: i.quantity,
    dosageForm: i.dosageForm,
    dosageMg: i.dosageMg,
  };
}

/** RULE: A new request starts REQUESTED with code `{DIST3}{1000+id}` and one history row. */
export async function createRequest(
  db: JubicareDb,
  auth: AuthContext,
  body: MedicineRequestCreate,
): Promise<MedicineRequestDetail> {
  const staff = requireStaff(auth);
  const district = must(await db.districts.get(staff.districtId), 'District');
  const now = new Date().toISOString();
  const tables = [db.medicineRequests, db.medicineRequestItems, db.medicineRequestHistory];
  const id = await db.transaction('rw', tables, async () => {
    const newId = await db.medicineRequests.add({
      partnerId: auth.partner.id,
      code: `TMP-${now}`,
      requestedBy: auth.user.id,
      stateId: staff.stateId,
      districtId: staff.districtId,
      status: 'REQUESTED',
      requestedAt: now,
      dispatchedAt: null,
      deliveredAt: null,
    });
    await db.medicineRequests.update(newId, { code: medicineRequestCode(district.name, newId) });
    await db.medicineRequestItems.bulkAdd(body.items.map((i) => toItemRow(newId, i)));
    await db.medicineRequestHistory.add({
      requestId: newId,
      fromStatus: null,
      toStatus: 'REQUESTED',
      changedBy: auth.user.id,
      changedAt: now,
    });
    return newId;
  });
  return requestDetail(db, auth, id);
}

async function moveTo(
  db: JubicareDb,
  auth: AuthContext,
  id: number,
  to: MedicineRequestStatus | ((cur: MedicineRequestRow) => MedicineRequestStatus),
  check: (cur: MedicineRequestRow, to: MedicineRequestStatus) => void,
): Promise<MedicineRequestDetail> {
  const now = new Date().toISOString();
  await db.transaction('rw', db.medicineRequests, db.medicineRequestHistory, async () => {
    const cur = (await visibleRequests(db, auth)).find((r) => r.id === id);
    if (!cur) throw notFound('Request');
    const target = typeof to === 'function' ? to(cur) : to;
    check(cur, target);
    await db.medicineRequests.update(id, {
      status: target,
      dispatchedAt:
        target === 'REQUESTED'
          ? null
          : target === 'DISPATCHED'
            ? cur.status === 'DELIVERED'
              ? cur.dispatchedAt
              : now
            : cur.dispatchedAt,
      deliveredAt: target === 'DELIVERED' ? now : null,
    });
    await db.medicineRequestHistory.add({
      requestId: id,
      fromStatus: cur.status,
      toStatus: target,
      changedBy: auth.user.id,
      changedAt: now,
    });
  });
  return requestDetail(db, auth, id);
}

export function transitionRequest(
  db: JubicareDb,
  auth: AuthContext,
  id: number,
  to: MedicineRequestStatus,
): Promise<MedicineRequestDetail> {
  return moveTo(db, auth, id, to, (cur, target) =>
    assertTransitionAllowed(auth.user.role, cur.status, target, cur.requestedBy === auth.user.id),
  );
}

export function revertRequest(
  db: JubicareDb,
  auth: AuthContext,
  id: number,
): Promise<MedicineRequestDetail> {
  return moveTo(
    db,
    auth,
    id,
    (cur) => revertTarget(cur.status),
    () => undefined,
  );
}
