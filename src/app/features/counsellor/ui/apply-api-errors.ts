/** Maps API field names to form paths, applies them, and reports whether any field matched. */
import type { FormGroup } from '@angular/forms';
import { ApiError } from '@core/api/api-error';
import { applyServerErrors } from '@shared/forms/server-errors';

export function applyMappedErrors(
  form: FormGroup,
  error: ApiError,
  fieldMap: Readonly<Record<string, string>>,
): boolean {
  const details = error.details.map((d) => ({ ...d, field: fieldMap[d.field] ?? d.field }));
  return applyServerErrors(form, new ApiError(error.code, error.message, error.status, details));
}
