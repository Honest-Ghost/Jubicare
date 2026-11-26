/** Puts VALIDATION_ERROR / CONFLICT field details from the API onto matching form controls. */
import type { FormGroup } from '@angular/forms';
import type { ApiError } from '@core/api/api-error';

export function applyServerErrors(form: FormGroup, error: ApiError): boolean {
  let applied = false;
  for (const d of error.details) {
    const control = form.get(d.field);
    if (control) {
      control.setErrors({ ...control.errors, server: d.message });
      control.markAsTouched();
      applied = true;
    }
  }
  return applied;
}

/** Marks everything touched and focuses the first invalid field (05 §3 scroll-to-first-error). */
export function revealErrors(form: FormGroup, host: HTMLElement): void {
  form.markAllAsTouched();
  queueMicrotask(() => {
    const first = host.querySelector<HTMLElement>(
      '.ng-invalid:not(form):not([formgroupname]):not(fieldset) input, input.ng-invalid, mat-select.ng-invalid, textarea.ng-invalid, [aria-invalid="true"]',
    );
    first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    first?.focus({ preventScroll: true });
  });
}
