import type { ProblemCode, ReasonCode } from '@upview/shared';

const STATUS: Record<ProblemCode, number> = {
  VALIDATION_FAILED: 400,
  UNAUTHENTICATED: 401,
  INVALID_CREDENTIALS: 401,
  PASSWORD_CHANGE_REQUIRED: 403,
  FORBIDDEN: 403,
  CSRF_FAILED: 403,
  NOT_FOUND: 404,
  VERSION_CONFLICT: 409,
  EMAIL_TAKEN: 409,
  INVALID_TRANSITION: 422,
  INVALID_REVIEWER: 422,
  RATE_LIMITED: 429,
  INTERNAL: 500,
};

export type FieldError = { path: string; message: string };

export class AppError extends Error {
  readonly status: number;
  constructor(
    readonly code: ProblemCode,
    detail: string,
    readonly extra: {
      reason?: ReasonCode;
      errors?: FieldError[];
      current?: unknown;
      retryAfter?: number;
      itemId?: number;
    } = {},
  ) {
    super(detail);
    this.status = STATUS[code];
  }
}

export const badRequest = (errors: FieldError[], detail = 'The request is not valid.') =>
  new AppError('VALIDATION_FAILED', detail, { errors });
export const unauthenticated = () => new AppError('UNAUTHENTICATED', 'Sign in to continue.');
export const invalidCredentials = () =>
  new AppError('INVALID_CREDENTIALS', 'Email or password is incorrect.');
export const passwordChangeRequired = () =>
  new AppError('PASSWORD_CHANGE_REQUIRED', 'You must set a new password before continuing.');
export const forbidden = (reason: ReasonCode, detail = 'You are not allowed to do that.') =>
  new AppError('FORBIDDEN', detail, { reason });
export const csrfFailed = () =>
  new AppError('CSRF_FAILED', 'Request origin or content type not allowed.');
export const notFound = () => new AppError('NOT_FOUND', 'Not found.');
export const versionConflict = (current: unknown) =>
  new AppError('VERSION_CONFLICT', 'This item changed since you loaded it.', { current });
export const emailTaken = () =>
  new AppError('EMAIL_TAKEN', 'A user with this email already exists.');
export const invalidTransition = (detail = 'That move is not allowed from the current status.') =>
  new AppError('INVALID_TRANSITION', detail);
export const invalidReviewer = (detail = 'That person cannot be the reviewer.') =>
  new AppError('INVALID_REVIEWER', detail);
export const rateLimited = (retryAfter: number) =>
  new AppError('RATE_LIMITED', 'Too many attempts. Try again later.', { retryAfter });

export const kebab = (code: ProblemCode) => code.toLowerCase().replaceAll('_', '-');
export const titleOf = (code: ProblemCode) => {
  const t = code.toLowerCase().replaceAll('_', ' ');
  return t[0]!.toUpperCase() + t.slice(1);
};
