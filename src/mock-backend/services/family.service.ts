/** Families (04 §4, CO-02/CO-03): registration creates the family and its head patient atomically. */
import type {
  FamilyCreate,
  FamilyCreated,
  FamilyRow as FamilyRowDto,
} from '@contracts/schemas/patients';
import type { ListQuery } from '@contracts/schemas/common';
import type { JubicareDb } from '../db';
import type { FamilyRow } from '../db-types';
import { encryptNationalId } from '../lib/crypto';
import { conflict, forbidden, must } from '../lib/errors';
import { matchesQuery, toId, toStr } from '../lib/text';
import { inScope, requireStaff, type AuthContext } from './auth-context';
import { Lookups } from './lookups';
import { familyCodeRoot, memberUniqueCode } from './rules/codes';

function toDto(f: FamilyRow, lk: Lookups): FamilyRowDto {
  return {
    id: toStr(f.id),
    headName: f.headName,
    codeRoot: f.codeRoot,
    uniqueCode: memberUniqueCode(f.codeRoot, 1),
    contactNo: f.contactNo,
    totalMembers: f.totalMembers,
    villageName: lk.villageName(f.villageId),
    blockName: lk.blockName(f.blockId),
    createdAt: f.createdAt,
  };
}

export async function listFamilies(
  db: JubicareDb,
  auth: AuthContext,
  query: ListQuery,
): Promise<FamilyRowDto[]> {
  const ids = [...(auth.villageIds ?? [])];
  const rows = await db.families.where('villageId').anyOf(ids).toArray();
  const lk = await Lookups.load(db);
  return rows
    .filter(
      (f) =>
        f.partnerId === auth.partner.id &&
        matchesQuery(query.q, f.headName, f.contactNo, f.codeRoot),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
    .map((f) => toDto(f, lk));
}

/**
 * RULE: Family registration creates the family and the head of household as patient member #1
 * in one transaction. The unique code root must be unique per partner (409 CONFLICT).
 * Geography is derived from the village (never trusted from the client).
 */
export async function registerFamily(
  db: JubicareDb,
  auth: AuthContext,
  body: FamilyCreate & { memberNo: 1 },
): Promise<FamilyCreated> {
  const staff = requireStaff(auth);
  const village = must(await db.villages.get(toId(body.villageId)), 'Village');
  if (!inScope(auth, village.id)) throw forbidden('This village is outside your area.');
  const codeRoot = familyCodeRoot(body.codePart1, body.codePart2);
  const now = new Date().toISOString();
  const nationalIdEnc = body.nationalId ? await encryptNationalId(body.nationalId) : null;
  const geo = {
    villageId: village.id,
    blockId: village.blockId,
    districtId: village.districtId,
    stateId: village.stateId,
  };
  const ids = await db.transaction('rw', db.families, db.patients, async () => {
    if (
      await db.families.where('[partnerId+codeRoot]').equals([auth.partner.id, codeRoot]).first()
    ) {
      throw conflict('A family with this unique code already exists', 'codePart2');
    }
    const familyId = await db.families.add({
      partnerId: auth.partner.id,
      codeRoot,
      headName: body.headName,
      totalMembers: body.totalMembers,
      employment: body.employment,
      income: body.income,
      contactNo: body.contactNo,
      ...geo,
      registeredBy: staff.id,
      createdAt: now,
    });
    const patientId = await db.patients.add({
      partnerId: auth.partner.id,
      familyId,
      memberNo: 1,
      uniqueCode: memberUniqueCode(codeRoot, 1),
      name: body.headName,
      gender: body.gender,
      ageYears: body.dob ? null : (body.ageYears ?? null),
      ageMonths: body.dob ? null : (body.ageMonths ?? null),
      dob: body.dob ?? null,
      contactNo: body.contactNo,
      bloodGroup: body.bloodGroup ?? null,
      heightCm: body.heightCm ?? null,
      weightKg: body.weightKg ?? null,
      category: body.category ?? null,
      isPwd: body.isPwd ?? null,
      pinCode: body.pinCode ?? null,
      address: body.address ?? null,
      nationalIdEnc,
      nationalIdLast4: body.nationalId ? body.nationalId.slice(-4) : null,
      ...geo,
      registeredBy: staff.id,
      createdAt: now,
      updatedAt: now,
    });
    return { familyId, patientId };
  });
  const family = must(await db.families.get(ids.familyId));
  return { family: toDto(family, await Lookups.load(db)), patientId: toStr(ids.patientId) };
}
