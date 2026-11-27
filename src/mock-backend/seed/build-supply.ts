/** Seed: pharmacist stock and medicine requests with items + history (07 §1). */
import type { MedicineRequestStatus } from '@contracts/enums';
import type { NamedRow, StaffProfileRow } from '../db-types';
import { medicineRequestCode } from '../services/rules/codes';
import { COMMON_MEDICINE_COUNT } from './build-appointments';
import { SEED_PARTNER_ID } from './build-masters';
import type { SeedContext } from './context';

function seedStock(
  ctx: SeedContext,
  pharmacist: StaffProfileRow,
  common: readonly NamedRow[],
): void {
  for (const m of ctx.rng.sample(common, 30)) {
    ctx.tables.medicineStock.push({
      id: ctx.nextId('medicineStock'),
      pharmacistId: pharmacist.id,
      medicineId: m.id,
      quantity: ctx.rng.chance(0.1) ? ctx.rng.int(0, 4) : ctx.rng.int(20, 400),
      updatedAt: `${ctx.daysAgo(2)}T06:00:00.000Z`,
    });
  }
}

function addHistory(
  ctx: SeedContext,
  requestId: number,
  from: MedicineRequestStatus | null,
  to: MedicineRequestStatus,
  by: number,
  at: string,
): void {
  ctx.tables.medicineRequestHistory.push({
    id: ctx.nextId('medicineRequestHistory'),
    requestId,
    fromStatus: from,
    toStatus: to,
    changedBy: by,
    changedAt: at,
  });
}

/** One request in `status` with 2–4 items and a history row per step. */
function seedRequest(
  ctx: SeedContext,
  pharmacist: StaffProfileRow,
  adminUserId: number,
  status: MedicineRequestStatus,
  index: number,
  common: readonly NamedRow[],
): void {
  const id = ctx.nextId('medicineRequests');
  const district = ctx.tables.districts.find((d) => d.id === pharmacist.districtId);
  const requestedAt = ctx.timestampOn(ctx.daysAgo(30 - index * 2));
  const dispatchedAt = status !== 'REQUESTED' ? ctx.timestampOn(ctx.daysAgo(29 - index * 2)) : null;
  const deliveredAt = status === 'DELIVERED' ? ctx.timestampOn(ctx.daysAgo(28 - index * 2)) : null;
  ctx.tables.medicineRequests.push({
    id,
    partnerId: SEED_PARTNER_ID,
    code: medicineRequestCode(district?.name ?? 'XXX', id),
    requestedBy: pharmacist.userId,
    stateId: pharmacist.stateId,
    districtId: pharmacist.districtId,
    status,
    requestedAt,
    dispatchedAt,
    deliveredAt,
  });
  for (const m of ctx.rng.sample(common, ctx.rng.int(2, 4))) {
    ctx.tables.medicineRequestItems.push({
      id: ctx.nextId('medicineRequestItems'),
      requestId: id,
      medicineId: m.id,
      quantity: ctx.rng.pick([50, 100, 200]),
    });
  }
  addHistory(ctx, id, null, 'REQUESTED', pharmacist.userId, requestedAt);
  if (dispatchedAt) addHistory(ctx, id, 'REQUESTED', 'DISPATCHED', adminUserId, dispatchedAt);
  if (deliveredAt) addHistory(ctx, id, 'DISPATCHED', 'DELIVERED', pharmacist.userId, deliveredAt);
}

/** Stock rows for pharmacist1 and medicine requests in all three states (≈ 6 / 3 / 2). */
export function buildStockAndRequests(ctx: SeedContext): void {
  const pharmacist = ctx.tables.staffProfiles.find((s) => s.role === 'PHARMACIST');
  const admin = ctx.tables.users.find((u) => u.role === 'ADMIN');
  if (!pharmacist || !admin) return;
  const common = ctx.tables.medicines.slice(0, COMMON_MEDICINE_COUNT);
  seedStock(ctx, pharmacist, common);
  const statuses: MedicineRequestStatus[] = [
    ...Array(6).fill('REQUESTED'),
    ...Array(3).fill('DISPATCHED'),
    ...Array(2).fill('DELIVERED'),
  ];
  statuses.forEach((status, i) => seedRequest(ctx, pharmacist, admin.id, status, i, common));
}
