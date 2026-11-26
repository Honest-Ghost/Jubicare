/** Date display helpers (01 §10): dd-MM-yyyy in lists, dd-MMM-yyyy on profiles; Asia/Kolkata. */
import { TZDate } from '@date-fns/tz';
import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { DATE_FORMATS, TIMEZONE } from '@contracts';

type DateInput = string | Date | null | undefined;

function toZoned(value: Exclude<DateInput, null | undefined>): TZDate {
  const date =
    typeof value === 'string'
      ? value.length === 10
        ? parseISO(`${value}T12:00:00+05:30`)
        : parseISO(value)
      : value;
  return new TZDate(date, TIMEZONE);
}

export function formatDate(value: DateInput, style: keyof typeof DATE_FORMATS = 'LIST'): string {
  return value ? format(toZoned(value), DATE_FORMATS[style]) : '—';
}

export function formatDateTime(value: DateInput): string {
  return value ? format(toZoned(value), 'dd-MMM-yyyy, hh:mm a') : '—';
}

/** Today (YYYY-MM-DD) in Asia/Kolkata. */
export function todayIso(): string {
  return format(new TZDate(new Date(), TIMEZONE), 'yyyy-MM-dd');
}

export function isoDate(date: Date): string {
  return format(new TZDate(date, TIMEZONE), 'yyyy-MM-dd');
}

/** "Today" / "Yesterday" / dd-MMM-yyyy chip text (CO-04). */
export function relativeDayLabel(value: DateInput): string {
  if (!value) return '—';
  const diff = differenceInCalendarDays(new TZDate(new Date(), TIMEZONE), toZoned(value));
  return diff === 0 ? 'Today' : diff === 1 ? 'Yesterday' : formatDate(value, 'PROFILE');
}

/** ₹ with Indian digit grouping. */
export function formatRupees(amount: number | null | undefined): string {
  return amount == null
    ? '—'
    : new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      }).format(amount);
}
