/** Seed: tenancy/branding, geography and clinical masters. */
import { placeholderLogoSvg, svgDataUri } from '../lib/placeholder-image';
import { DISEASES, MEDICINES, SYMPTOMS } from './data/clinical';
import {
  DISTRICT_PLANS,
  STATE_NAMES,
  VILLAGE_PREFIXES,
  VILLAGE_SUFFIXES,
  type BlockPlan,
} from './data/geography';
import type { SeedContext } from './context';

export const SEED_PARTNER_ID = 1;

export function buildBranding(ctx: SeedContext): void {
  const createdAt = `${ctx.daysAgo(400)}T04:30:00.000Z`;
  ctx.tables.partners.push({
    id: SEED_PARTNER_ID,
    name: 'Medihelp Foundation',
    shortName: 'Medihelp',
    legalName: 'Jubilant Bhartia Foundation',
    logoUrl: svgDataUri(placeholderLogoSvg('Medihelp', '#0B4F9E')),
    techPartnerName: 'Technology Partner',
    primaryColor: '#0B4F9E',
    isActive: true,
    createdAt,
  });
  ctx.tables.sponsors.push({
    id: 1,
    partnerId: SEED_PARTNER_ID,
    name: 'New Holland Agriculture',
    logoUrl: svgDataUri(placeholderLogoSvg('New Holland', '#0A3F7F')),
    tagline: 'जान भी, शान भी!',
  });
}

export function buildGeography(ctx: SeedContext): void {
  STATE_NAMES.forEach((name, i) => ctx.tables.states.push({ id: i + 1, name }));
  const stateId = (name: string): number =>
    STATE_NAMES.indexOf(name as (typeof STATE_NAMES)[number]) + 1;
  for (const plan of DISTRICT_PLANS) {
    const district = { id: ctx.nextId('districts'), stateId: stateId(plan.state), name: plan.name };
    ctx.tables.districts.push(district);
    ctx.districtsByName.set(district.name, district);
    for (const blockPlan of plan.blocks) buildBlock(ctx, district.stateId, district.id, blockPlan);
  }
}

function buildBlock(ctx: SeedContext, stateId: number, districtId: number, plan: BlockPlan): void {
  const block = { id: ctx.nextId('blocks'), stateId, districtId, name: plan.name };
  ctx.tables.blocks.push(block);
  ctx.blocksByName.set(block.name, block);
  const names = new Set(plan.villages);
  while (names.size < plan.villageCount) {
    names.add(`${ctx.rng.pick(VILLAGE_PREFIXES)}${ctx.rng.pick(VILLAGE_SUFFIXES)}`);
  }
  for (const name of names) {
    ctx.tables.villages.push({
      id: ctx.nextId('villages'),
      stateId,
      districtId,
      blockId: block.id,
      name,
    });
  }
}

export function buildClinicalMasters(ctx: SeedContext): void {
  DISEASES.forEach((name, i) => ctx.tables.diseases.push({ id: i + 1, name }));
  SYMPTOMS.forEach((name, i) => ctx.tables.symptoms.push({ id: i + 1, name }));
  MEDICINES.forEach((name, i) => ctx.tables.medicines.push({ id: i + 1, name }));
}
