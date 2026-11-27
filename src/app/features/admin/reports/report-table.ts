/** Pure helpers turning a chart response into a report table and CSV (unit-tested). */
import type { ChartResponse } from '@contracts';

export interface ReportRow {
  readonly label: string;
  readonly values: readonly number[];
  readonly total: number;
  /** Share of the grand total, 0–100 (one decimal). */
  readonly share: number;
}
export interface ReportTable {
  readonly series: readonly string[];
  readonly rows: readonly ReportRow[];
  readonly total: number;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * RULE: report rows carry one value per series plus a row total and share of the grand total;
 * ranked reports sort by total (desc, then label), ordinal ones keep the source order.
 */
export function toReportTable(res: ChartResponse, ranked: boolean): ReportTable {
  const base =
    'rows' in res
      ? {
          series: ['Patients'],
          rows: res.rows.map((r) => ({ label: r.location, values: [r.count] })),
        }
      : {
          series: res.series.map((s) => s.name),
          rows: res.labels.map((label, i) => ({
            label,
            values: res.series.map((s) => s.data[i] ?? 0),
          })),
        };
  const withTotals = base.rows.map((r) => ({ ...r, total: r.values.reduce((a, b) => a + b, 0) }));
  const total = withTotals.reduce((a, r) => a + r.total, 0);
  const rows = withTotals.map((r) => ({
    ...r,
    share: total ? round1((r.total / total) * 100) : 0,
  }));
  if (ranked) rows.sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));
  return { series: base.series, rows, total };
}

const cell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV with a UTF-8 BOM so Excel opens Hindi/special characters correctly. */
export function reportCsv(table: ReportTable, dimension: string): string {
  const multi = table.series.length > 1;
  const rows: (string | number)[][] = [
    [dimension, ...(multi ? table.series : []), 'Total', 'Share %'],
    ...table.rows.map((r) => [r.label, ...(multi ? r.values : []), r.total, r.share]),
    ['Total', ...(multi ? table.series.map(() => '') : []), table.total, table.total ? 100 : 0],
  ];
  return '\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n');
}
