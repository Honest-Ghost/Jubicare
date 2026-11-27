/**
 * Compact outlined fields: labels stay on the border, a slim 16px hint row keeps errors from
 * shifting layout (UI audit). Provided by the lazy shells and by dialogs (which resolve from the
 * root injector) rather than app.config, so Material form-field code stays out of the main bundle.
 */
import type { Provider } from '@angular/core';
import {
  MAT_FORM_FIELD_DEFAULT_OPTIONS,
  type MatFormFieldDefaultOptions,
} from '@angular/material/form-field';

const DEFAULTS: MatFormFieldDefaultOptions = {
  appearance: 'outline',
  floatLabel: 'always',
  subscriptSizing: 'fixed',
};

export const FORM_FIELD_DEFAULTS: Provider[] = [
  { provide: MAT_FORM_FIELD_DEFAULT_OPTIONS, useValue: DEFAULTS },
];
