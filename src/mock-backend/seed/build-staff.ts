/** Seed: users, staff profiles, scope access rows and field-team areas (07 §1). */
import type { Role, StaffRole } from '@contracts/enums';
import type { StaffProfileRow } from '../db-types';
import { placeholderSignatureSvg } from '../lib/placeholder-image';
import { SEED_PARTNER_ID } from './build-masters';
import type { SeedContext } from './context';
import {
  DEMO_ADMIN,
  FEMALE_FIRST_NAMES,
  MALE_FIRST_NAMES,
  NAMED_STAFF,
  REGIONAL_DISTRICTS,
  SURNAMES,
  type NamedStaffSeed,
} from './data/people';

const PASSWORD_PLACEHOLDER = '__HASHED_IN_FINALIZE__';

function addUser(ctx: SeedContext, role: Role, username: string): number {
  const id = ctx.nextId('users');
  const createdAt = `${ctx.daysAgo(300)}T05:00:00.000Z`;
  ctx.tables.users.push({
    id,
    partnerId: SEED_PARTNER_ID,
    role,
    username,
    passwordHash: PASSWORD_PLACEHOLDER,
    isActive: true,
    failedLoginCount: 0,
    lockedUntil: null,
    lastLoginAt: `${ctx.daysAgo(1)}T06:15:00.000Z`,
    createdAt,
    updatedAt: createdAt,
  });
  ctx.usernames.set(id, username);
  return id;
}

function addSignature(ctx: SeedContext, userId: number, fullName: string): number {
  const id = ctx.nextId('attachments');
  const svg = placeholderSignatureSvg(fullName);
  ctx.attachmentSvg.set(id, svg);
  ctx.tables.attachments.push({
    id,
    partnerId: SEED_PARTNER_ID,
    kind: 'SIGNATURE',
    storageKey: `seed/signature-${id}.svg`,
    mime: 'image/svg+xml',
    sizeBytes: svg.length,
    uploadedBy: userId,
    activityId: null,
    attendanceId: null,
    createdAt: `${ctx.daysAgo(300)}T05:00:00.000Z`,
  });
  return id;
}

interface StaffInput {
  readonly role: StaffRole;
  readonly username: string;
  readonly fullName: string;
  readonly districtId: number;
  readonly blockId: number | null;
  readonly villageId: number | null;
  readonly registrationNo?: string;
  readonly degree?: string;
  readonly status?: 'ACTIVE' | 'INACTIVE';
}

function addStaff(ctx: SeedContext, input: StaffInput): StaffProfileRow {
  const userId = addUser(ctx, input.role, input.username);
  const district = ctx.tables.districts.find((d) => d.id === input.districtId);
  const createdAt = `${ctx.daysAgo(300)}T05:00:00.000Z`;
  const row: StaffProfileRow = {
    id: ctx.nextId('staffProfiles'),
    userId,
    partnerId: SEED_PARTNER_ID,
    role: input.role,
    fullName: input.fullName,
    registrationNo: input.registrationNo ?? null,
    contactNo: ctx.rng.mobile(),
    applicable: 'BOTH',
    stateId: district?.stateId ?? 1,
    districtId: input.districtId,
    blockId: input.blockId,
    villageId: input.villageId,
    degree: input.degree ?? null,
    address: `${district?.name ?? ''} MMU base`,
    description: null,
    status: input.status ?? 'ACTIVE',
    profileImageId: null,
    signatureImageId:
      input.role === 'PHARMACIST' ? null : addSignature(ctx, userId, input.fullName),
    createdAt,
    updatedAt: createdAt,
  };
  ctx.tables.staffProfiles.push(row);
  return row;
}

function grantBlocks(
  ctx: SeedContext,
  staff: StaffProfileRow,
  blockIds: number[],
  withVillages: boolean,
): void {
  for (const blockId of blockIds) {
    ctx.tables.staffBlockAccess.push({ staffId: staff.id, blockId });
    if (!withVillages) continue;
    for (const v of ctx.villagesOfBlock(blockId))
      ctx.tables.staffVillageAccess.push({ staffId: staff.id, villageId: v.id });
  }
}

function addNamedStaff(ctx: SeedContext, seed: NamedStaffSeed): StaffProfileRow {
  const block = seed.block ? ctx.block(seed.block) : null;
  const village =
    block && seed.village
      ? ctx.villagesOfBlock(block.id).find((v) => v.name === seed.village)
      : undefined;
  const staff = addStaff(ctx, {
    ...seed,
    districtId: ctx.district(seed.district).id,
    blockId: block?.id ?? null,
    villageId: village?.id ?? null,
  });
  if (seed.blockAccess)
    grantBlocks(
      ctx,
      staff,
      seed.blockAccess.map((b) => ctx.block(b).id),
      seed.villageAccess === 'all-of-blocks',
    );
  return staff;
}

function randomPersonName(ctx: SeedContext, prefix = ''): string {
  const first = ctx.rng.chance(0.5)
    ? ctx.rng.pick(MALE_FIRST_NAMES)
    : ctx.rng.pick(FEMALE_FIRST_NAMES);
  return `${prefix}${first} ${ctx.rng.pick(SURNAMES)}`;
}

/** Builds demo accounts, regional teams and the areas used by later builders. */
export function buildStaff(ctx: SeedContext): void {
  addUser(ctx, 'ADMIN', DEMO_ADMIN.username);
  const named = new Map(NAMED_STAFF.map((s) => [s.username, addNamedStaff(ctx, s)]));
  const get = (u: string): StaffProfileRow => named.get(u) as StaffProfileRow; // all keys come from NAMED_STAFF
  const talegaon = ctx.villagesOfBlock(ctx.block('Talegaon').id);
  const khed = ctx.villagesOfBlock(ctx.block('Khed').id);
  ctx.areas.push(
    {
      key: 'talegaon',
      counsellor: get('counsellor1'),
      doctor: get('doctor1'),
      pharmacist: get('pharmacist1'),
      villages: talegaon,
      patientCount: 130,
      familyCount: 15,
      plan: { attended: 121, delivered: 12, notRequired: 6, pending: 51, notAssigned: 2 },
    },
    {
      key: 'khed',
      counsellor: get('counsellor2'),
      doctor: get('doctor2'),
      pharmacist: get('pharmacist1'),
      villages: khed,
      patientCount: 45,
      familyCount: 6,
      plan: { attended: 35, delivered: 6, notRequired: 3, pending: 15, notAssigned: 1 },
    },
  );
  REGIONAL_DISTRICTS.forEach((name, i) => buildRegionalTeam(ctx, name, i));
}

function buildRegionalTeam(ctx: SeedContext, districtName: string, index: number): void {
  const district = ctx.district(districtName);
  const blockIds = ctx.tables.blocks.filter((b) => b.districtId === district.id).map((b) => b.id);
  const base = { districtId: district.id, blockId: null, villageId: null };
  const counsellor = addStaff(ctx, {
    ...base,
    role: 'COUNSELLOR',
    username: `counsellor${index + 3}`,
    fullName: randomPersonName(ctx),
  });
  const doctor = addStaff(ctx, {
    ...base,
    role: 'DOCTOR',
    username: `doctor${index + 4}`,
    fullName: randomPersonName(ctx, 'Dr. '),
    registrationNo: String(5000 + index * 37),
    degree: ctx.rng.pick(['MBBS', 'MBBS, MD', 'BAMS']),
  });
  const pharmacist = addStaff(ctx, {
    ...base,
    role: 'PHARMACIST',
    username: `pharmacist${index + 2}`,
    fullName: randomPersonName(ctx),
  });
  grantBlocks(ctx, counsellor, blockIds, false);
  grantBlocks(ctx, pharmacist, blockIds, true);
  ctx.areas.push({
    key: districtName,
    counsellor,
    doctor,
    pharmacist,
    villages: ctx.villagesOfDistrict(district.id),
    patientCount: 42,
    familyCount: index < 4 ? 2 : 1,
    plan: { attended: 55, delivered: 33, notRequired: 4, pending: 12, notAssigned: 1 },
  });
}
