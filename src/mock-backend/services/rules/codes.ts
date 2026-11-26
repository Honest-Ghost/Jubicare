/** Identifier and code formats (03 §0, §2). */
import { MEDICINE_REQUEST_CODE_OFFSET } from '@contracts/constants';

/**
 * RULE: The Patient ID shown in the UI is the patients row id followed by the partner short
 * name in brackets, e.g. `1618001 (Medihelp)`.
 */
export function patientDisplayId(patientId: number, partnerShortName: string): string {
  return `${patientId} (${partnerShortName})`;
}

/**
 * RULE: Medicine request code = first three letters of the district name, upper-cased,
 * followed by (1000 + request id), e.g. Chitradurga + id 1884 → `CHI2884`.
 * Insert the request first, then set the code in the same transaction.
 */
export function medicineRequestCode(districtName: string, requestId: number): string {
  const prefix = districtName
    .replace(/[^A-Za-z]/g, '')
    .slice(0, 3)
    .toUpperCase();
  return `${prefix}${MEDICINE_REQUEST_CODE_OFFSET + requestId}`;
}

/**
 * RULE: A family's code root is `{part1}-{part2}` (upper-cased); each member's Unique Code is
 * `{codeRoot}-{memberNo}`; the head of household is member 1 [ASSUMPTION A-10].
 */
export function familyCodeRoot(part1: string, part2: string): string {
  return `${part1.trim()}-${part2.trim()}`.toUpperCase();
}

export function memberUniqueCode(codeRoot: string, memberNo: number): string {
  return `${codeRoot}-${memberNo}`;
}
