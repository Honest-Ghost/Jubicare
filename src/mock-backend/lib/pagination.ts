/** Server-style pagination identical to the PHP contract (04 §12): page + pageSize → slice + meta. */
import type { PageMeta } from '@contracts/schemas/common';

export interface PageRequest {
  readonly page: number;
  readonly pageSize: number;
}

export interface PageResult<T> {
  readonly data: T[];
  readonly meta: PageMeta;
}

/** Slices an already filtered + sorted list. */
export function paginate<T>(rows: readonly T[], req: PageRequest): PageResult<T> {
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / req.pageSize));
  const start = (req.page - 1) * req.pageSize;
  return {
    data: rows.slice(start, start + req.pageSize),
    meta: { page: req.page, pageSize: req.pageSize, total, totalPages },
  };
}

type SortValue = string | number | null | undefined;

/**
 * Deterministic sort: by the selected key (prefix `-` for descending) with `id` as tiebreaker,
 * mirroring `ORDER BY key, id` in SQL.
 */
export function sortRows<T extends { id: number }>(
  rows: T[],
  sort: string | undefined,
  pick: Readonly<Record<string, (row: T) => SortValue>>,
  fallback: string,
): T[] {
  const spec = sort && pick[sort.replace(/^-/, '')] ? sort : fallback;
  const desc = spec.startsWith('-');
  const getter = pick[spec.replace(/^-/, '')] ?? (() => 0);
  return [...rows].sort((a, b) => {
    const va = getter(a) ?? '';
    const vb = getter(b) ?? '';
    const cmp = va < vb ? -1 : va > vb ? 1 : a.id - b.id;
    return desc ? -cmp : cmp;
  });
}
