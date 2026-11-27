/** Staff write helpers: validation, column mapping and access-list replacement (AD-06/09/12). */
import type { StaffRole } from '@contracts/enums';
import { staffRoleIssues, type StaffCreate, type StaffUpdate } from '@contracts/schemas/staff';
import type { JubicareDb } from '../db';
import type { StaffProfileRow } from '../db-types';
import { conflict, must, validationError } from '../lib/errors';
import { toId } from '../lib/text';
import type { AuthContext } from './auth-context';

export async function assertProfileValid(
  db: JubicareDb,
  auth: AuthContext,
  role: StaffRole,
  body: Partial<StaffCreate>,
  exceptId?: number,
): Promise<void> {
  const issues = staffRoleIssues(role, body);
  if (issues.length) throw validationError(issues);
  if (body.districtId) {
    const d = must(await db.districts.get(toId(body.districtId)), 'District');
    if (body.stateId && d.stateId !== toId(body.stateId))
      throw validationError([
        { field: 'districtId', message: 'District does not belong to the state' },
      ]);
  }
  if (body.registrationNo) {
    const clash = await db.staffProfiles
      .filter(
        (s) =>
          s.partnerId === auth.partner.id &&
          s.id !== exceptId &&
          s.registrationNo === body.registrationNo,
      )
      .first();
    if (clash) throw conflict('This registration number is already used', 'registrationNo');
  }
}

export function profileColumns(body: StaffUpdate): Partial<StaffProfileRow> {
  const cols: Partial<StaffProfileRow> = {};
  const set = <K extends keyof StaffProfileRow>(k: K, v: StaffProfileRow[K] | undefined) =>
    v !== undefined && (cols[k] = v);
  const id = (v: string | null | undefined) =>
    v === undefined ? undefined : v === null ? null : toId(v);
  set('fullName', body.fullName);
  set('contactNo', body.contactNo);
  set('registrationNo', body.registrationNo ?? undefined);
  set('applicable', body.applicable);
  set('stateId', id(body.stateId) ?? undefined);
  set('districtId', id(body.districtId) ?? undefined);
  set('blockId', id(body.blockId));
  set('villageId', id(body.villageId));
  set('degree', body.degree);
  set('address', body.address);
  set('description', body.description);
  set('status', body.status);
  set('profileImageId', id(body.profileImageId));
  set('signatureImageId', id(body.signatureImageId));
  return cols;
}

export async function writeAccess(
  db: JubicareDb,
  staffId: number,
  body: StaffUpdate,
): Promise<void> {
  if (body.blockAccessIds) {
    await db.staffBlockAccess.where('staffId').equals(staffId).delete();
    await db.staffBlockAccess.bulkAdd(
      body.blockAccessIds.map((b) => ({ staffId, blockId: toId(b) })),
    );
  }
  if (body.villageAccessIds) {
    await db.staffVillageAccess.where('staffId').equals(staffId).delete();
    await db.staffVillageAccess.bulkAdd(
      body.villageAccessIds.map((v) => ({ staffId, villageId: toId(v) })),
    );
  }
}
