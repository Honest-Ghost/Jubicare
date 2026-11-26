/** CSV export rules (01 §10, 02 §7.2): UTF-8 BOM, header row, formula-injection escaping. */
import { CSV_FORMULA_PREFIXES } from '@contracts/constants';
import { todayIst } from './dates';

export interface CsvColumn<T> {
  readonly header: string;
  readonly value: (row: T) => string | number | null | undefined;
}

const BOM = '﻿';

/** Escapes one cell: neutralises leading = + - @ and quotes when needed. */
export function escapeCsvCell(raw: string | number | null | undefined): string {
  let text = raw === null || raw === undefined ? '' : String(raw);
  if (CSV_FORMULA_PREFIXES.some((p) => text.startsWith(p))) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv<T>(columns: readonly CsvColumn<T>[], rows: readonly T[]): string {
  const header = columns.map((c) => escapeCsvCell(c.header)).join(',');
  const body = rows.map((row) => columns.map((c) => escapeCsvCell(c.value(row))).join(','));
  return BOM + [header, ...body].join('\r\n') + '\r\n';
}

/** `{entity}-{yyyyMMdd}.csv` */
export function csvFilename(entity: string): string {
  return `${entity}-${todayIst().replace(/-/g, '')}.csv`;
}
