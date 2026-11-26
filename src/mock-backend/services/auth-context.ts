/** The authenticated caller as seen by every service: user, staff profile, partner and scope. */
import type { PartnerRow, StaffProfileRow, UserRow } from '../db-types';
import type { JubicareDb } from '../db';
import { forbidden, must } from '../lib/errors';
import { todayIst } from '../lib/dates';
import { resolveScopeVillageIds } from './rules/scope-rules';

export interface AuthContext {
  readonly user: UserRow;
  readonly staff: StaffProfileRow | null;
  readonly partner: PartnerRow;
  /** Village ids the caller may see; `null` = whole partner (ADMIN). */
  readonly villageIds: ReadonlySet<number> | null;
  /** Today in Asia/Kolkata (YYYY-MM-DD). */
  readonly today: string;
}

/** Loads the caller's context and resolves their village scope once per request (04 §12). */
export async function loadAuthContext(db: JubicareDb, user: UserRow): Promise<AuthContext> {
  const partner = must(await db.partners.get(user.partnerId), 'Partner');
  const staff = (await db.staffProfiles.where('userId').equals(user.id).first()) ?? null;
  const villageIds = staff ? new Set(await staffVillageIds(db, staff)) : null;
  return { user, staff, partner, villageIds, today: todayIst() };
}

/** resolveScope for one staff member (see rules/scope-rules.ts). */
export async function staffVillageIds(db: JubicareDb, staff: StaffProfileRow): Promise<number[]> {
  const [villageAccess, blockAccess, villages] = await Promise.all([
    db.staffVillageAccess.where('staffId').equals(staff.id).toArray(),
    db.staffBlockAccess.where('staffId').equals(staff.id).toArray(),
    db.villages.toArray(),
  ]);
  return resolveScopeVillageIds(
    {
      villageId: staff.villageId,
      blockId: staff.blockId,
      districtId: staff.districtId,
      villageAccess: villageAccess.map((r) => r.villageId),
      blockAccess: blockAccess.map((r) => r.blockId),
    },
    villages,
  );
}

/** True when the village is inside the caller's scope. */
export function inScope(auth: AuthContext, villageId: number): boolean {
  return auth.villageIds === null || auth.villageIds.has(villageId);
}

/** Field-role endpoints need a staff profile; returns it or throws FORBIDDEN. */
export function requireStaff(auth: AuthContext): StaffProfileRow {
  if (!auth.staff) throw forbidden('This action needs a field staff account.');
  return auth.staff;
}
