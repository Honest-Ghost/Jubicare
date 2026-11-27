import { describe, expect, it } from 'vitest';
import { reportCsv, toReportTable } from './report-table';

describe('report-table', () => {
  it('ranks labelled series by total with share of grand total', () => {
    const t = toReportTable(
      {
        total: 10,
        labels: ['Fever', 'Cough', 'Anaemia'],
        series: [{ name: 'Patients', data: [2, 5, 3] }],
      },
      true,
    );
    expect(t.total).toBe(10);
    expect(t.rows.map((r) => r.label)).toEqual(['Cough', 'Anaemia', 'Fever']);
    expect(t.rows[0]).toMatchObject({ total: 5, share: 50 });
  });

  it('keeps source order for ordinal reports and sums every series', () => {
    const t = toReportTable(
      {
        total: 9,
        labels: ['0-17', '18-24'],
        series: [
          { name: 'Male', data: [1, 4] },
          { name: 'Female', data: [2, 2] },
        ],
      },
      false,
    );
    expect(t.rows.map((r) => [r.label, r.total])).toEqual([
      ['0-17', 3],
      ['18-24', 6],
    ]);
    expect(t.series).toEqual(['Male', 'Female']);
  });

  it('reshapes location rows and exports a quoted, BOM-prefixed CSV', () => {
    const t = toReportTable({ total: 3, rows: [{ location: 'Nira, Pune', count: 3 }] }, true);
    const csv = reportCsv(t, 'Location');
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv).toContain('"Nira, Pune",3,100');
    expect(csv.split('\r\n')).toHaveLength(3);
  });

  it('handles an empty result without dividing by zero', () => {
    const t = toReportTable({ total: 0, labels: ['A'], series: [{ name: 'P', data: [0] }] }, true);
    expect(t.rows[0]?.share).toBe(0);
  });
});
