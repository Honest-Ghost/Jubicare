/** Denormalised geography copied from a village/patient row (03 §0: set by the service, never by the client). */
export interface Geo {
  villageId: number;
  blockId: number;
  districtId: number;
  stateId: number;
}

export function geoOf(
  row: { villageId?: number; id?: number; blockId: number; districtId: number; stateId: number },
  isVillage = false,
): Geo {
  return {
    villageId: isVillage ? (row.id as number) : (row.villageId as number),
    blockId: row.blockId,
    districtId: row.districtId,
    stateId: row.stateId,
  };
}
