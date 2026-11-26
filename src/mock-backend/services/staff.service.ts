/** Staff CRUD (04 §3, AD-05…AD-13): one implementation for doctors, counsellors and pharmacists. */
import { STAFF_SLUG_TO_ROLE, type StaffRole, type StaffRoleSlug } from '@contracts/enums';
import {
  staffRoleIssues,
  type StaffCreate,
  type StaffDetail,
  type StaffListQuery,
  type StaffRow as StaffDto,
  type StaffUpdate,
} from '@contracts/schemas/staff';
import type { JubicareDb } from '../db';
import type { StaffProfileRow } from '../db-types';
import { hashPassword } from '../lib/crypto';
import { conflict, must, notFound, validationError } from '../lib/errors';
import { matchesQuery, toId, toStr, toStrOrNull } from '../lib/text';
import type { AuthContext } from './auth-context';
import { Lookups } from './lookups';

export const roleOf = (slug: StaffRoleSlug): StaffRole => STAFF_SLUG_TO_ROLE[slug];

/** Loads a staff member of the given role in the caller's partner, or NOT_FOUND. */
export async function staffOfRole(
  db: JubicareDb,
  auth: AuthContext,
  slug: StaffRoleSlug,
  id: number,
): Promise<StaffProfileRow> {
  const staff = await db.staffProfiles.get(id);
  if (!staff || staff.role !== roleOf(slug) || staff.partnerId !== auth.partner.id)
    throw notFound('Staff member');
  return staff;
}

function toRow(s: StaffProfileRow, lk: Lookups, patientCount?: number): StaffDto {
  return {
    id: toStr(s.id),
    role: s.role,
    fullName: s.fullName,
    registrationNo: s.registrationNo,
    contactNo: s.contactNo,
    address: s.address,
    stateId: toStr(s.stateId),
    stateName: lk.stateName(s.stateId),
    districtId: toStr(s.districtId),
    districtName: lk.districtName(s.districtId),
    status: s.status,
    ...(patientCount === undefined ? {} : { patientCount }),
  };
}

export async function toStaffDetail(
  db: JubicareDb,
  auth: AuthContext,
  s: StaffProfileRow,
): Promise<StaffDetail> {
  const [lk, user, blocks, villages] = await Promise.all([
    Lookups.load(db),
    db.users.get(s.userId),
    db.staffBlockAccess.where('staffId').equals(s.id).toArray(),
    db.staffVillageAccess.where('staffId').equals(s.id).toArray(),
  ]);
  const fileUrl = (id: number | null) => (id === null ? null : `/files/${id}`);
  return {
    ...toRow(s, lk),
    userId: toStr(s.userId),
    username: user?.username ?? '',
    partnerName: auth.partner.name,
    applicable: s.applicable,
    blockId: toStrOrNull(s.blockId),
    blockName: s.blockId ? lk.blockName(s.blockId) : null,
    villageId: toStrOrNull(s.villageId),
    villageName: s.villageId ? lk.villageName(s.villageId) : null,
    degree: s.degree,
    description: s.description,
    profileImageId: toStrOrNull(s.profileImageId),
    profileImageUrl: fileUrl(s.profileImageId),
    signatureImageId: toStrOrNull(s.signatureImageId),
    signatureImageUrl: fileUrl(s.signatureImageId),
    blockAccessIds: blocks.map((b) => toStr(b.blockId)),
    villageAccessIds: villages.map((v) => toStr(v.villageId)),
    lastSyncedAt: user?.lastLoginAt ?? null,
  };
}

/** RULE: Doctor rows add patientCount = distinct patients with an appointment assigned to them. */
export async function listStaff(
  db: JubicareDb,
  auth: AuthContext,
  slug: StaffRoleSlug,
  q: StaffListQuery,
): Promise<StaffDto[]> {
  const role = roleOf(slug);
  const [lk, rows] = await Promise.all([
    Lookups.load(db),
    db.staffProfiles.where('role').equals(role).toArray(),
  ]);
  const counts = new Map<number, Set<number>>();
  if (role === 'DOCTOR') {
    for (const a of await db.appointments.where('partnerId').equals(auth.partner.id).toArray()) {
      if (a.doctorId !== null)
        counts.set(a.doctorId, (counts.get(a.doctorId) ?? new Set()).add(a.patientId));
    }
  }
  return rows
    .filter(
      (s) =>
        s.partnerId === auth.partner.id &&
        (!q.stateId || s.stateId === toId(q.stateId)) &&
        (!q.districtId || s.districtId === toId(q.districtId)),
    )
    .filter(
      (s) =>
        (!q.status || s.status === q.status) &&
        matchesQuery(q.q, s.fullName, s.contactNo, s.registrationNo),
    )
    .sort((a, b) => a.fullName.localeCompare(b.fullName))
    .map((s) => toRow(s, lk, role === 'DOCTOR' ? (counts.get(s.id)?.size ?? 0) : undefined));
}

async function assertProfileValid(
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

function profileColumns(body: StaffUpdate): Partial<StaffProfileRow> {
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

async function writeAccess(db: JubicareDb, staffId: number, body: StaffUpdate): Promise<void> {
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

/** RULE: Creating staff creates the login user (unique username per partner) and profile together. */
export async function createStaff(
  db: JubicareDb,
  auth: AuthContext,
  slug: StaffRoleSlug,
  body: StaffCreate,
): Promise<StaffDetail> {
  const role = roleOf(slug);
  await assertProfileValid(db, auth, role, body);
  const now = new Date().toISOString();
  const staffId = await db.transaction(
    'rw',
    [db.users, db.staffProfiles, db.staffBlockAccess, db.staffVillageAccess],
    async () => {
      if (
        await db.users
          .where('[partnerId+username]')
          .equals([auth.partner.id, body.username])
          .first()
      )
        throw conflict('This username is taken', 'username');
      const userId = await db.users.add({
        partnerId: auth.partner.id,
        role,
        username: body.username,
        passwordHash: await hashPassword(body.password, body.username),
        isActive: true,
        failedLoginCount: 0,
        lockedUntil: null,
        lastLoginAt: null,
        createdAt: now,
        updatedAt: now,
      });
      const id = await db.staffProfiles.add({
        userId,
        partnerId: auth.partner.id,
        role,
        fullName: body.fullName,
        registrationNo: null,
        contactNo: body.contactNo,
        applicable: 'BOTH',
        stateId: toId(body.stateId),
        districtId: toId(body.districtId),
        blockId: null,
        villageId: null,
        degree: null,
        address: null,
        description: null,
        status: 'ACTIVE',
        profileImageId: null,
        signatureImageId: null,
        createdAt: now,
        updatedAt: now,
        ...profileColumns(body),
      });
      await writeAccess(db, id, body);
      return id;
    },
  );
  return toStaffDetail(db, auth, must(await db.staffProfiles.get(staffId)));
}

export async function updateStaff(
  db: JubicareDb,
  auth: AuthContext,
  slug: StaffRoleSlug,
  id: number,
  body: StaffUpdate,
): Promise<StaffDetail> {
  const current = await staffOfRole(db, auth, slug, id);
  await assertProfileValid(
    db,
    auth,
    current.role,
    {
      registrationNo: current.registrationNo,
      ...body,
      blockAccessIds: body.blockAccessIds ?? ['keep'],
      villageAccessIds: body.villageAccessIds ?? ['keep'],
    },
    id,
  );
  await db.staffProfiles.update(id, {
    ...profileColumns(body),
    updatedAt: new Date().toISOString(),
  });
  await writeAccess(db, id, body);
  return toStaffDetail(db, auth, must(await db.staffProfiles.get(id)));
}

export async function resetPassword(
  db: JubicareDb,
  auth: AuthContext,
  slug: StaffRoleSlug,
  id: number,
  newPassword: string,
): Promise<void> {
  const staff = await staffOfRole(db, auth, slug, id);
  const user = must(await db.users.get(staff.userId), 'User');
  await db.users.update(user.id, {
    passwordHash: await hashPassword(newPassword, user.username),
    failedLoginCount: 0,
    lockedUntil: null,
    updatedAt: new Date().toISOString(),
  });
  await db.refreshTokens
    .where('userId')
    .equals(user.id)
    .modify({ revokedAt: new Date().toISOString() });
}
