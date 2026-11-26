/**
 * Name lookups for DTO mapping (the SQL equivalent is a JOIN). Master tables are small, so they
 * are loaded once per request into maps.
 */
import type { JubicareDb } from '../db';
import type {
  BlockRow,
  DistrictRow,
  NamedRow,
  StaffProfileRow,
  StateRow,
  VillageRow,
} from '../db-types';

const byId = <T extends { id: number }>(rows: T[]): Map<number, T> =>
  new Map(rows.map((r) => [r.id, r]));

export class Lookups {
  private constructor(
    readonly states: Map<number, StateRow>,
    readonly districts: Map<number, DistrictRow>,
    readonly blocks: Map<number, BlockRow>,
    readonly villages: Map<number, VillageRow>,
    readonly diseases: Map<number, NamedRow>,
    readonly symptoms: Map<number, NamedRow>,
    readonly medicines: Map<number, NamedRow>,
    readonly staff: Map<number, StaffProfileRow>,
  ) {}

  static async load(db: JubicareDb): Promise<Lookups> {
    const [s, d, b, v, dis, sym, med, staff] = await Promise.all([
      db.states.toArray(),
      db.districts.toArray(),
      db.blocks.toArray(),
      db.villages.toArray(),
      db.diseases.toArray(),
      db.symptoms.toArray(),
      db.medicines.toArray(),
      db.staffProfiles.toArray(),
    ]);
    return new Lookups(
      byId(s),
      byId(d),
      byId(b),
      byId(v),
      byId(dis),
      byId(sym),
      byId(med),
      byId(staff),
    );
  }

  stateName = (id: number): string => this.states.get(id)?.name ?? '';
  districtName = (id: number): string => this.districts.get(id)?.name ?? '';
  blockName = (id: number | null): string => (id === null ? '' : (this.blocks.get(id)?.name ?? ''));
  villageName = (id: number | null): string =>
    id === null ? '' : (this.villages.get(id)?.name ?? '');
  staffName = (id: number | null): string | null =>
    id === null ? null : (this.staff.get(id)?.fullName ?? null);
  diseaseName = (id: number): string => this.diseases.get(id)?.name ?? '';
  symptomName = (id: number): string => this.symptoms.get(id)?.name ?? '';
  medicineName = (id: number): string => this.medicines.get(id)?.name ?? '';

  /** "Village, Block, District, State" as shown in AD-02. */
  address(row: {
    villageId: number;
    blockId: number;
    districtId: number;
    stateId: number;
  }): string {
    return [
      this.villageName(row.villageId),
      this.blockName(row.blockId),
      this.districtName(row.districtId),
      this.stateName(row.stateId),
    ]
      .filter(Boolean)
      .join(', ');
  }
}
