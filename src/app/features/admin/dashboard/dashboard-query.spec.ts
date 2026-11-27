import { describe, expect, it } from 'vitest';
import { percentChange, previousRange, rangeLabel, type DashboardFilters } from './dashboard-query';

const f = (fromDate: string, toDate: string): DashboardFilters => ({
  stateId: '',
  districtId: '',
  blockId: '',
  fromDate,
  toDate,
});

describe('dashboard-query', () => {
  it('previous period has the same length and ends the day before', () => {
    expect(previousRange(f('2026-11-01', '2026-11-27'))).toMatchObject({
      fromDate: '2026-10-05',
      toDate: '2026-10-31',
    });
    expect(previousRange(f('2026-11-27', '2026-11-27'))).toMatchObject({
      fromDate: '2026-11-26',
      toDate: '2026-11-26',
    });
    expect(previousRange(f('', ''))).toBeNull();
  });

  it('percent change is rounded and null without a baseline', () => {
    expect(percentChange(589, 257)).toBe(129);
    expect(percentChange(8, 8)).toBe(0);
    expect(percentChange(5, 10)).toBe(-50);
    expect(percentChange(5, 0)).toBeNull();
    expect(percentChange(5, null)).toBeNull();
  });

  it('formats readable range labels', () => {
    expect(rangeLabel(f('2026-11-01', '2026-11-27'))).toBe('1 Nov – 27 Nov 2026');
    expect(rangeLabel(f('2026-11-27', '2026-11-27'))).toBe('27 Nov 2026');
    expect(rangeLabel(f('2025-12-15', '2026-01-10'))).toBe('15 Dec 2025 – 10 Jan 2026');
  });
});
