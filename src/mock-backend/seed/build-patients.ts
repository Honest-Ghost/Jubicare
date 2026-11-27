/** Seed: families (with unique codes) and patients per area (07 §1). */
import { CATEGORIES, type Gender } from '@contracts/enums';
import { BLOOD_GROUPS, EMPLOYMENT_VALUES, INCOME_VALUES } from '@contracts/options';
import { PATIENT_ID_START } from '@contracts/constants';
import type { PatientRow, VillageRow } from '../db-types';
import { addDays } from '../lib/dates';
import { geoOf } from '../services/geo';
import { SEED_PARTNER_ID } from './build-masters';
import type { SeedArea, SeedContext } from './context';
import { FEMALE_FIRST_NAMES, MALE_FIRST_NAMES, SURNAMES } from './data/people';

/** Age distribution across the dashboard bands (children included). */
function randomAge(ctx: SeedContext): number {
  const band = ctx.rng.next();
  if (band < 0.18) return ctx.rng.int(0, 17);
  if (band < 0.3) return ctx.rng.int(18, 24);
  if (band < 0.48) return ctx.rng.int(25, 34);
  if (band < 0.64) return ctx.rng.int(35, 44);
  if (band < 0.78) return ctx.rng.int(45, 54);
  if (band < 0.9) return ctx.rng.int(55, 64);
  return ctx.rng.int(65, 88);
}

function randomGender(ctx: SeedContext): Gender {
  const r = ctx.rng.next();
  return r < 0.49 ? 'MALE' : r < 0.99 ? 'FEMALE' : 'OTHER';
}

function firstName(ctx: SeedContext, gender: Gender): string {
  return gender === 'MALE' ? ctx.rng.pick(MALE_FIRST_NAMES) : ctx.rng.pick(FEMALE_FIRST_NAMES);
}

interface PatientSeedInput {
  readonly area: SeedArea;
  readonly village: VillageRow;
  readonly gender: Gender;
  readonly age: number;
  readonly surname: string;
  readonly contactNo: string;
  readonly family?: { id: number; codeRoot: string; memberNo: number; withAdvance: boolean };
}

function makePatient(ctx: SeedContext, input: PatientSeedInput): PatientRow {
  const useDob = ctx.rng.chance(0.25);
  const dob = useDob ? addDays(ctx.today, -(input.age * 365 + ctx.rng.int(0, 364))) : null;
  const advance = input.family?.withAdvance ?? false;
  const created = `${ctx.daysAgo(65)}T05:00:00.000Z`; // re-anchored to the first appointment later
  return {
    id: ctx.nextId('patients', PATIENT_ID_START),
    partnerId: SEED_PARTNER_ID,
    familyId: input.family?.id ?? null,
    memberNo: input.family?.memberNo ?? null,
    uniqueCode: input.family ? `${input.family.codeRoot}-${input.family.memberNo}` : null,
    name: `${firstName(ctx, input.gender)} ${input.surname}`,
    gender: input.gender,
    ageYears: useDob ? null : input.age,
    ageMonths: useDob ? null : ctx.rng.int(0, 11),
    dob,
    contactNo: input.contactNo,
    bloodGroup: advance ? ctx.rng.pick(BLOOD_GROUPS) : null,
    heightCm: advance ? ctx.rng.int(input.age < 12 ? 80 : 145, input.age < 12 ? 140 : 180) : null,
    weightKg: advance ? ctx.rng.int(input.age < 12 ? 12 : 42, input.age < 12 ? 35 : 88) : null,
    category: advance ? ctx.rng.pick(CATEGORIES) : null,
    isPwd: advance ? ctx.rng.chance(0.04) : null,
    pinCode: advance ? String(ctx.rng.int(400000, 499999)) : null,
    address: advance ? `House ${ctx.rng.int(1, 300)}, ${input.village.name}` : null,
    nationalIdEnc: null, // encrypted during finalize from `pendingNationalIds`
    nationalIdLast4: null,
    villageId: input.village.id,
    blockId: input.village.blockId,
    districtId: input.village.districtId,
    stateId: input.village.stateId,
    registeredBy: input.area.counsellor.id,
    createdAt: created,
    updatedAt: created,
  };
}

/** Members of one family: head (member #1) + relatives sharing the phone and code root. */
function buildMembers(
  ctx: SeedContext,
  area: SeedArea,
  village: VillageRow,
  family: { id: number; codeRoot: string },
  count: number,
): PatientRow[] {
  const surname = ctx.rng.pick(SURNAMES);
  const contactNo = ctx.rng.mobile();
  const members: PatientRow[] = [];
  for (let memberNo = 1; memberNo <= count; memberNo++) {
    const isHead = memberNo === 1;
    const gender = isHead ? (ctx.rng.chance(0.7) ? 'MALE' : 'FEMALE') : randomGender(ctx);
    const age = isHead
      ? ctx.rng.int(28, 66)
      : memberNo === 2
        ? ctx.rng.int(24, 60)
        : ctx.rng.int(1, 22);
    const p = makePatient(ctx, {
      area,
      village,
      gender,
      age,
      surname,
      contactNo,
      family: { ...family, memberNo, withAdvance: true },
    });
    if (isHead || ctx.rng.chance(0.4))
      ctx.pendingNationalIds.set(p.id, `9999${String(ctx.rng.int(0, 99999999)).padStart(8, '0')}`);
    members.push(p);
  }
  return members;
}

/** One family = head of household (member #1) + up to 3 members sharing a phone and code root. */
function buildFamily(ctx: SeedContext, area: SeedArea, familyId: number): PatientRow[] {
  const village = ctx.rng.pick(area.villages);
  const part1 = village.name
    .replace(/[^A-Za-z]/g, '')
    .slice(0, 3)
    .toUpperCase();
  const codeRoot = `${part1}-${String(familyId).padStart(4, '0')}`;
  const memberCount = ctx.rng.int(1, 4);
  const members = buildMembers(ctx, area, village, { id: familyId, codeRoot }, memberCount);
  const head = members[0] as PatientRow;
  ctx.tables.families.push({
    id: familyId,
    partnerId: SEED_PARTNER_ID,
    codeRoot,
    headName: head.name,
    totalMembers: memberCount + ctx.rng.int(0, 3),
    employment: ctx.rng.pick(EMPLOYMENT_VALUES),
    income: ctx.rng.pick(INCOME_VALUES),
    contactNo: head.contactNo ?? '',
    ...geoOf(village, true),
    registeredBy: area.counsellor.id,
    createdAt: head.createdAt,
  });
  return members;
}

export function buildPatients(ctx: SeedContext): void {
  for (const area of ctx.areas) {
    const patients: PatientRow[] = [];
    for (let f = 0; f < area.familyCount; f++)
      patients.push(...buildFamily(ctx, area, ctx.nextId('families')));
    while (patients.length < area.patientCount) {
      const village = ctx.rng.pick(area.villages);
      const gender = randomGender(ctx);
      patients.push(
        makePatient(ctx, {
          area,
          village,
          gender,
          age: randomAge(ctx),
          surname: ctx.rng.pick(SURNAMES),
          contactNo: ctx.rng.mobile(),
        }),
      );
    }
    ctx.areaPatients.set(area.key, patients);
    ctx.tables.patients.push(...patients);
  }
}
