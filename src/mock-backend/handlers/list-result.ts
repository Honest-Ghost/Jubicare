/** One helper for every list endpoint: paginate, or export the full filtered list as CSV. */
import { csvFilename, toCsv, type CsvColumn } from '../lib/csv';
import { paginate } from '../lib/pagination';
import { csvFile, json, type HandlerResult } from './types';

export interface CsvSpec<T> {
  readonly entity: string;
  readonly columns: readonly CsvColumn<T>[];
}

interface ListQuery {
  readonly page: number;
  readonly pageSize: number;
  readonly format?: 'csv';
}

export function listResult<T>(
  rows: readonly T[],
  query: ListQuery,
  csv?: CsvSpec<T>,
  extraMeta?: object,
): HandlerResult {
  if (query.format === 'csv' && csv)
    return csvFile(csvFilename(csv.entity), toCsv(csv.columns, rows));
  const page = paginate(rows, query);
  return json(page.data, extraMeta ? { ...page.meta, ...extraMeta } : page.meta);
}
