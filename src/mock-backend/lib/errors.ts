/** Domain errors thrown by mock services; the router maps them to the error envelope (04 header). */
import type { ErrorCode } from '@contracts/enums';
import type { ErrorDetail } from '@contracts/schemas/common';

export class DomainError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly details?: ErrorDetail[],
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

export const notFound = (what = 'Record'): DomainError =>
  new DomainError('NOT_FOUND', `${what} not found`);
export const forbidden = (message = 'You do not have access to this resource'): DomainError =>
  new DomainError('FORBIDDEN', message);
export const invalidState = (message: string): DomainError =>
  new DomainError('INVALID_STATE', message);
export const conflict = (message: string, field?: string): DomainError =>
  new DomainError('CONFLICT', message, field ? [{ field, message }] : undefined);
export const validationError = (details: ErrorDetail[]): DomainError =>
  new DomainError('VALIDATION_ERROR', 'Some fields are invalid', details);
export const unauthenticated = (message = 'Please sign in again'): DomainError =>
  new DomainError('UNAUTHENTICATED', message);

/** Throws NOT_FOUND when `value` is null/undefined; narrows the type otherwise. */
export function must<T>(value: T | null | undefined, what?: string): T {
  if (value === null || value === undefined) throw notFound(what);
  return value;
}
