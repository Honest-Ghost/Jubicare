/** Turns a control's ValidationErrors into one friendly message (single source of error copy). */
import { Pipe, type PipeTransform } from '@angular/core';
import type { ValidationErrors } from '@angular/forms';

export function errorMessage(
  errors: ValidationErrors | null | undefined,
  label = 'This field',
): string {
  if (!errors) return '';
  if (errors['required']) return `${label} is required`;
  if (errors['email']) return 'Enter a valid email';
  if (errors['minlength'])
    return `${label} must be at least ${(errors['minlength'] as { requiredLength: number }).requiredLength} characters`;
  if (errors['maxlength'])
    return `${label} must be at most ${(errors['maxlength'] as { requiredLength: number }).requiredLength} characters`;
  if (errors['min']) return `${label} must be at least ${(errors['min'] as { min: number }).min}`;
  if (errors['max']) return `${label} must be at most ${(errors['max'] as { max: number }).max}`;
  if (errors['server']) return String(errors['server']);
  const custom = Object.values(errors).find((v) => typeof v === 'string');
  return typeof custom === 'string' ? custom : `${label} is invalid`;
}

@Pipe({ name: 'formError' })
export class FormErrorPipe implements PipeTransform {
  transform(errors: ValidationErrors | null | undefined, label?: string): string {
    return errorMessage(errors, label);
  }
}
