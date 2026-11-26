/** Staff village scope resolution (03 §0) — the same order the PHP backend must implement. */

export interface ScopeInput {
  readonly villageId: number | null;
  readonly blockId: number | null;
  readonly districtId: number;
  /** Rows of staff_village_access. */
  readonly villageAccess: readonly number[];
  /** Rows of staff_block_access. */
  readonly blockAccess: readonly number[];
}

export interface VillageRef {
  readonly id: number;
  readonly blockId: number;
  readonly districtId: number;
}

/**
 * RULE (resolveScope): a staff member's villages are, in order of precedence:
 * 1) explicit village access; else 2) all villages of the blocks in block access; else
 * 3) their own village; else 4) all villages of their own block; else 5) all villages of their
 * own district. Every scoped query filters `village_id IN (scope)`.
 */
export function resolveScopeVillageIds(
  staff: ScopeInput,
  villages: readonly VillageRef[],
): number[] {
  if (staff.villageAccess.length) return [...staff.villageAccess];
  if (staff.blockAccess.length) {
    const blocks = new Set(staff.blockAccess);
    return villages.filter((v) => blocks.has(v.blockId)).map((v) => v.id);
  }
  if (staff.villageId !== null) return [staff.villageId];
  if (staff.blockId !== null)
    return villages.filter((v) => v.blockId === staff.blockId).map((v) => v.id);
  return villages.filter((v) => v.districtId === staff.districtId).map((v) => v.id);
}
