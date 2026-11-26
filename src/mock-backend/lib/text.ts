/** Small text helpers shared by services. */

/** Case-insensitive "contains" used for `q` filters. Empty query matches everything. */
export function matchesQuery(
  query: string | undefined,
  ...fields: (string | null | undefined)[]
): boolean {
  if (!query) return true;
  const needle = query.trim().toLowerCase();
  return fields.some((f) => (f ?? '').toLowerCase().includes(needle));
}

/** Numeric id from a contract string id. */
export const toId = (id: string): number => Number(id);
/** Contract string id from a numeric row id. */
export const toStr = (id: number): string => String(id);
export const toStrOrNull = (id: number | null | undefined): string | null =>
  id == null ? null : String(id);
