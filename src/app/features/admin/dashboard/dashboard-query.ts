/** Dashboard filter state shared by the filter bar, KPI tiles and every chart panel. */
import { differenceInCalendarDays, format, subDays } from 'date-fns';
import { isoDate } from '@core/util/date';

export interface DashboardFilters {
  readonly stateId: string;
  readonly districtId: string;
  readonly blockId: string;
  readonly fromDate: string;
  readonly toDate: string;
}

const day = (iso: string) => new Date(`${iso}T12:00:00`);

/**
 * RULE: KPI deltas compare against the immediately preceding period of equal length
 * (e.g. 1–27 Nov → 5–31 Oct). Returns null when the range is open-ended.
 */
export function previousRange(f: DashboardFilters): DashboardFilters | null {
  if (!f.fromDate || !f.toDate) return null;
  const from = day(f.fromDate);
  const length = differenceInCalendarDays(day(f.toDate), from) + 1;
  const prevTo = subDays(from, 1);
  return { ...f, fromDate: isoDate(subDays(prevTo, length - 1)), toDate: isoDate(prevTo) };
}

/** Percentage change, or null when there is no baseline to compare with. */
export function percentChange(current: number, previous: number | null | undefined): number | null {
  if (previous === null || previous === undefined || previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** “1 Nov – 27 Nov 2026” (or a single day). */
export function rangeLabel(f: DashboardFilters): string {
  if (!f.fromDate || !f.toDate) return 'All time';
  const a = day(f.fromDate);
  const b = day(f.toDate);
  if (f.fromDate === f.toDate) return format(a, 'd MMM yyyy');
  return a.getFullYear() === b.getFullYear()
    ? `${format(a, 'd MMM')} – ${format(b, 'd MMM yyyy')}`
    : `${format(a, 'd MMM yyyy')} – ${format(b, 'd MMM yyyy')}`;
}
