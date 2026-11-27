/** AD-01 quick ranges resolved client-side to fromDate/toDate in Asia/Kolkata (04 §8). */
import { addDays, startOfMonth, startOfWeek, startOfYear } from 'date-fns';
import { TZDate } from '@date-fns/tz';
import { TIMEZONE } from '@contracts';
import { isoDate } from '@core/util/date';

export type DatePreset = 'TODAY' | 'WEEK' | 'MONTH' | 'YEAR';
export const DATE_PRESETS: readonly { value: DatePreset; label: string }[] = [
  { value: 'TODAY', label: 'Today' },
  { value: 'WEEK', label: 'This Week' },
  { value: 'MONTH', label: 'This Month' },
  { value: 'YEAR', label: 'This Year' },
];

export function presetRange(
  preset: DatePreset,
  now: Date = new Date(),
): { fromDate: string; toDate: string } {
  const today = new TZDate(now, TIMEZONE);
  const start =
    preset === 'TODAY'
      ? today
      : preset === 'WEEK'
        ? startOfWeek(today, { weekStartsOn: 1 })
        : preset === 'MONTH'
          ? startOfMonth(today)
          : startOfYear(today);
  return { fromDate: isoDate(start), toDate: isoDate(addDays(today, 0)) };
}
