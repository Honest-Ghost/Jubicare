/** Age derivation and dashboard bands (03 §2). */
import { AGE_BANDS } from '@contracts/constants';
import { yearsBetween } from '../../lib/dates';

/** RULE: Display age = stored age in years, or computed from the date of birth. */
export function effectiveAge(
  p: { ageYears: number | null; dob: string | null },
  today: string,
): number | null {
  if (p.ageYears !== null) return p.ageYears;
  return p.dob ? Math.max(0, yearsBetween(p.dob, today)) : null;
}

/** RULE: Age chart bands are 0–17, 18–24, 25–34, 35–44, 45–54, 55–64, 65+. */
export function ageBandLabel(age: number): string {
  return AGE_BANDS.find((b) => age >= b.min && age <= b.max)?.label ?? '65+';
}
