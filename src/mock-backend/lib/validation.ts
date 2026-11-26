/** Zod → VALIDATION_ERROR details (`[{ field, message }]`, 04 header). */
import type { z } from 'zod';
import type { ErrorDetail } from '@contracts/schemas/common';
import { validationError } from './errors';

export function issuesToDetails(issues: readonly z.core.$ZodIssue[]): ErrorDetail[] {
  return issues.map((issue) => ({
    field: issue.path.map(String).join('.') || '_',
    message: issue.message,
  }));
}

/** Parses or throws a 422 with field-level details. */
export function parseOrThrow<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) throw validationError(issuesToDetails(result.error.issues));
  return result.data;
}
