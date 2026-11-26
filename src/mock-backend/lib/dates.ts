/** Date helpers. Storage is UTC; "today" is computed in Asia/Kolkata (04 §12). */
import { TIMEZONE } from '@contracts/constants';

const isoDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** `YYYY-MM-DD` of an instant, in Asia/Kolkata. */
export function isoDateInIst(instant: Date = new Date()): string {
  return isoDateFormatter.format(instant);
}

export const todayIst = (): string => isoDateInIst(new Date());
export const nowIso = (): string => new Date().toISOString();

/** Adds days to a `YYYY-MM-DD` date (calendar arithmetic, timezone-free). */
export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** True when `date` (YYYY-MM-DD) is within the optional inclusive range. */
export function isWithin(date: string, from?: string, to?: string): boolean {
  return (!from || date >= from) && (!to || date <= to);
}

/** Whole years between a date of birth and a reference date. */
export function yearsBetween(dob: string, reference: string): number {
  const [by = 0, bm = 0, bd = 0] = dob.split('-').map(Number);
  const [ry = 0, rm = 0, rd = 0] = reference.split('-').map(Number);
  const hadBirthday = rm > bm || (rm === bm && rd >= bd);
  return ry - by - (hadBirthday ? 0 : 1);
}
