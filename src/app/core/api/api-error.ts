/** Maps any HTTP failure to a typed ApiError with a friendly message (02 §5.8: never raw text). */
import { HttpErrorResponse } from '@angular/common/http';
import type { ErrorCode, ErrorDetail } from '@contracts';

const FRIENDLY: Readonly<Record<ErrorCode | 'NETWORK', string>> = {
  VALIDATION_ERROR: 'Please check the highlighted fields.',
  UNAUTHENTICATED: 'Your session has ended. Please sign in again.',
  FORBIDDEN: "You don't have access to this.",
  NOT_FOUND: "We couldn't find what you were looking for.",
  CONFLICT: 'This conflicts with an existing record.',
  INVALID_STATE: 'This action is no longer possible.',
  CAPTCHA_INVALID: 'Invalid credentials or captcha',
  RATE_LIMITED: 'Too many attempts. Please wait a few minutes and try again.',
  INTERNAL: 'Something went wrong. Please try again.',
  NETWORK: "You're offline or the server can't be reached. Please try again.",
};

export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode | 'NETWORK',
    message: string,
    readonly status: number,
    readonly details: readonly ErrorDetail[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** Field-level message from the server, if any. */
  fieldMessage(field: string): string | undefined {
    return this.details.find((d) => d.field === field)?.message;
  }
}

interface ErrorEnvelopeLike {
  error?: { code?: string; message?: string; details?: ErrorDetail[] };
}

/** Server messages for business errors are written for users; anything else gets a generic text. */
const TRUSTED_MESSAGE_CODES: readonly string[] = [
  'CONFLICT',
  'INVALID_STATE',
  'RATE_LIMITED',
  'VALIDATION_ERROR',
  'NOT_FOUND',
];

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!(error instanceof HttpErrorResponse)) return new ApiError('INTERNAL', FRIENDLY.INTERNAL, 0);
  if (error.status === 0) return new ApiError('NETWORK', FRIENDLY.NETWORK, 0);
  const body = (error.error ?? {}) as ErrorEnvelopeLike;
  const code = (body.error?.code ?? 'INTERNAL') as ErrorCode;
  const known = code in FRIENDLY ? code : 'INTERNAL';
  const serverText = body.error?.message;
  const message =
    TRUSTED_MESSAGE_CODES.includes(known) && serverText ? serverText : FRIENDLY[known];
  return new ApiError(known, message, error.status, body.error?.details ?? []);
}
