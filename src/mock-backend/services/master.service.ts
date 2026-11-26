/** Master data (04 §2): generic CRUD for geography and clinical masters. No deletes (03 §3). */
import type { MasterEntity } from '@contracts/enums';
import { OPTIONS_SEARCH_LIMIT } from '@contracts/constants';
import { STATIC_OPTION_LISTS } from '@contracts/options';
import type {
  MasterBundle,
  MasterCreate,
  MasterListQuery,
  MasterOptionsQuery,
  MasterRow,
  MasterUpdate,
} from '@contracts/schemas/master';
import type { IdName } from '@contracts/schemas/common';
import type { JubicareDb } from '../db';
import type { BlockRow, DistrictRow, NamedRow, VillageRow } from '../db-types';
import { conflict, must, validationError } from '../lib/errors';
import { matchesQuery, toId, toStr } from '../lib/text';
import type { AuthContext } from './auth-context';
import { Lookups } from './lookups';

type AnyMasterRow = NamedRow & Partial<Pick<VillageRow, 'stateId' | 'districtId' | 'blockId'>>;
const LOCATION_ENTITIES: readonly MasterEntity[] = ['states', 'districts', 'blocks', 'villages'];

/** Row → DTO with parent names (rows include `stateName`, `districtName`, `blockName`). */
function toDto(row: AnyMasterRow, lk: Lookups): MasterRow {
  const dto: MasterRow = { id: toStr(row.id), name: row.name };
  if (row.stateId !== undefined)
    Object.assign(dto, { stateId: toStr(row.stateId), stateName: lk.stateName(row.stateId) });
  if (row.districtId !== undefined)
    Object.assign(dto, {
      districtId: toStr(row.districtId),
      districtName: lk.districtName(row.districtId),
    });
  if (row.blockId !== undefined)
    Object.assign(dto, { blockId: toStr(row.blockId), blockName: lk.blockName(row.blockId) });
  return dto;
}

const table = (db: JubicareDb, entity: MasterEntity) => db.table<AnyMasterRow, number>(entity);

function matchesFilters(
  row: AnyMasterRow,
  f: { stateId?: string; districtId?: string; blockId?: string; q?: string },
): boolean {
  return (
    (!f.stateId || row.stateId === toId(f.stateId)) &&
    (!f.districtId || row.districtId === toId(f.districtId)) &&
    (!f.blockId || row.blockId === toId(f.blockId)) &&
    matchesQuery(f.q, row.name)
  );
}

export async function listMaster(
  db: JubicareDb,
  entity: MasterEntity,
  query: MasterListQuery,
): Promise<MasterRow[]> {
  const [rows, lk] = await Promise.all([table(db, entity).toArray(), Lookups.load(db)]);
  return rows
    .filter((r) => matchesFilters(r, query))
    .sort((a, b) => a.id - b.id)
    .map((r) => toDto(r, lk));
}

/** Derives parent ids server-side from the direct parent (village → block → district → state). */
async function withParents(
  db: JubicareDb,
  entity: MasterEntity,
  body: MasterUpdate,
): Promise<Partial<AnyMasterRow>> {
  const row: Partial<AnyMasterRow> = body.name ? { name: body.name.trim() } : {};
  if (entity === 'districts' && body.stateId)
    row.stateId = must(await db.states.get(toId(body.stateId)), 'State').id;
  if (entity === 'blocks' && body.districtId) {
    const d: DistrictRow = must(await db.districts.get(toId(body.districtId)), 'District');
    Object.assign(row, { districtId: d.id, stateId: d.stateId });
  }
  if (entity === 'villages' && body.blockId) {
    const b: BlockRow = must(await db.blocks.get(toId(body.blockId)), 'Block');
    Object.assign(row, { blockId: b.id, districtId: b.districtId, stateId: b.stateId });
  }
  return row;
}

/** RULE: Names are unique within their parent (state name globally, district per state, …) → 409. */
async function assertUniqueName(
  db: JubicareDb,
  entity: MasterEntity,
  row: Partial<AnyMasterRow>,
  exceptId?: number,
): Promise<void> {
  const parentKey =
    entity === 'districts'
      ? 'stateId'
      : entity === 'blocks'
        ? 'districtId'
        : entity === 'villages'
          ? 'blockId'
          : null;
  const clash = await table(db, entity)
    .filter(
      (r) =>
        r.id !== exceptId &&
        r.name.toLowerCase() === row.name?.toLowerCase() &&
        (!parentKey || r[parentKey] === row[parentKey]),
    )
    .first();
  if (clash) throw conflict(`"${row.name}" already exists`, 'name');
}

export async function createMaster(
  db: JubicareDb,
  entity: MasterEntity,
  body: MasterCreate,
): Promise<MasterRow> {
  const row = await withParents(db, entity, body);
  await assertUniqueName(db, entity, row);
  const id = await table(db, entity).add(row as AnyMasterRow);
  return toDto(must(await table(db, entity).get(id)), await Lookups.load(db));
}

export async function updateMaster(
  db: JubicareDb,
  entity: MasterEntity,
  id: number,
  body: MasterUpdate,
): Promise<MasterRow> {
  const current = must(await table(db, entity).get(id), 'Record');
  const patch = await withParents(db, entity, body);
  if (Object.keys(patch).length === 0)
    throw validationError([{ field: 'name', message: 'Nothing to update' }]);
  const merged = { ...current, ...patch };
  await assertUniqueName(db, entity, merged, id);
  await table(db, entity).put(merged);
  return toDto(merged, await Lookups.load(db));
}

/** RULE: Location options for non-admin callers are restricted to their scope. */
export async function masterOptions(
  db: JubicareDb,
  entity: MasterEntity,
  query: MasterOptionsQuery,
  auth: AuthContext,
): Promise<IdName[]> {
  const rows = await table(db, entity).toArray();
  const lk = await Lookups.load(db);
  const scoped =
    LOCATION_ENTITIES.includes(entity) && auth.villageIds !== null
      ? scopeFilter(entity, auth.villageIds, lk)
      : () => true;
  return rows
    .filter((r) => matchesFilters(r, query) && scoped(r))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, query.q ? OPTIONS_SEARCH_LIMIT : undefined)
    .map((r) => ({ id: toStr(r.id), name: r.name }));
}

function scopeFilter(
  entity: MasterEntity,
  villageIds: ReadonlySet<number>,
  lk: Lookups,
): (r: AnyMasterRow) => boolean {
  const villages = [...villageIds]
    .map((id) => lk.villages.get(id))
    .filter((v): v is VillageRow => !!v);
  const keys: Record<string, Set<number>> = {
    states: new Set(villages.map((v) => v.stateId)),
    districts: new Set(villages.map((v) => v.districtId)),
    blocks: new Set(villages.map((v) => v.blockId)),
    villages: new Set(villageIds),
  };
  return (r) => keys[entity]?.has(r.id) ?? true;
}

export async function masterBundle(db: JubicareDb, auth: AuthContext): Promise<MasterBundle> {
  const lk = await Lookups.load(db);
  const all = { stateId: undefined, districtId: undefined, blockId: undefined, q: undefined };
  const scopedIds = async (entity: MasterEntity) =>
    new Set((await masterOptions(db, entity, all, auth)).map((o) => o.id));
  const pick = async (entity: MasterEntity, rows: AnyMasterRow[]) => {
    const ids = await scopedIds(entity);
    return rows.filter((r) => ids.has(toStr(r.id))).map((r) => toDto(r, lk));
  };
  const named = (m: Map<number, NamedRow>): IdName[] =>
    [...m.values()].map((r) => ({ id: toStr(r.id), name: r.name }));
  return {
    generatedAt: new Date().toISOString(),
    states: await pick('states', [...lk.states.values()]),
    districts: await pick('districts', [...lk.districts.values()]),
    blocks: await pick('blocks', [...lk.blocks.values()]),
    villages: await pick('villages', [...lk.villages.values()]),
    diseases: named(lk.diseases),
    symptoms: named(lk.symptoms),
    medicines: named(lk.medicines),
    options: {
      employment: [...STATIC_OPTION_LISTS.employment],
      income: [...STATIC_OPTION_LISTS.income],
      activityTypes: [...STATIC_OPTION_LISTS.activityTypes],
      bloodGroups: [...STATIC_OPTION_LISTS.bloodGroups],
      categories: [...STATIC_OPTION_LISTS.categories],
    },
  };
}
