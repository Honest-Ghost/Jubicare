/**
 * Angular validators that reuse contract constants (02 §1). Each error carries its own
 * human message so FormErrorPipe can show it verbatim (01 §10 "Contact number must be 10 digits").
 */
import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { PATTERNS, VITAL_RANGES, type NumericRange, type VitalKey } from '@contracts';

const patternWith =
  (re: RegExp, key: string, message: string): ValidatorFn =>
  (c: AbstractControl): ValidationErrors | null =>
    c.value === null || c.value === '' || re.test(String(c.value)) ? null : { [key]: message };

export const AppValidators = {
  mobile: patternWith(PATTERNS.MOBILE, 'mobile', 'Contact number must be 10 digits starting 6–9'),
  aadhaar: patternWith(PATTERNS.AADHAAR, 'aadhaar', 'Aadhaar number must be 12 digits'),
  pinCode: patternWith(PATTERNS.PIN_CODE, 'pinCode', 'Pin code must be 6 digits'),
  codePart: patternWith(PATTERNS.CODE_PART, 'codePart', 'Use 1–20 letters or digits'),
  username: patternWith(PATTERNS.USERNAME, 'username', 'Username: 3–100 letters, digits, . _ -'),

  /** Inclusive numeric range with a labelled message. Empty values pass (use `required`). */
  range(range: NumericRange, label: string): ValidatorFn {
    return (c) => {
      if (c.value === null || c.value === '') return null;
      const n = Number(c.value);
      return Number.isFinite(n) && n >= range.min && n <= range.max
        ? null
        : { range: `${label} must be between ${range.min} and ${range.max}` };
    };
  },

  vital(key: VitalKey, label: string): ValidatorFn {
    return AppValidators.range(VITAL_RANGES[key], label);
  },

  /** Group validator: `endKey` ≥ `startKey` (MMU km, BP high > low uses `strict`). */
  notLessThan(startKey: string, endKey: string, message: string, strict = false): ValidatorFn {
    return (g) => {
      const start = g.get(startKey)?.value;
      const end = g.get(endKey)?.value;
      if (start === null || start === '' || end === null || end === '') return null;
      const ok = strict ? Number(end) > Number(start) : Number(end) >= Number(start);
      return ok ? null : { [`${endKey}Order`]: message };
    };
  },

  /** At least one of the boolean controls is true (CO-07 attendance). */
  anyTrue(keys: readonly string[], message: string): ValidatorFn {
    return (g) => (keys.some((k) => g.get(k)?.value === true) ? null : { anyTrue: message });
  },

  /** Array control with at least `min` items (photos, prescription lines). */
  minItems(min: number, message: string): ValidatorFn {
    return (c) => (Array.isArray(c.value) && c.value.length >= min ? null : { minItems: message });
  },
};
