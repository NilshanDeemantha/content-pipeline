export const STATUSES = [
  'draft',
  'in_review',
  'partially_approved',
  'changes_requested',
  'approved',
  'published',
  'deleted',
] as const;
export type Status = (typeof STATUSES)[number];

export const ACTIVE_STATUSES = [
  'draft',
  'in_review',
  'partially_approved',
  'changes_requested',
  'approved',
] as const satisfies readonly Status[];

export const ROLES = ['lead', 'reviewer', 'creator'] as const;
export type Role = (typeof ROLES)[number];

export const ACTIONS = [
  'submit',
  'approve',
  'request_changes',
  'resubmit',
  'withdraw',
  'change_reviewer',
  'publish',
  'delete',
] as const;
export type ActionName = (typeof ACTIONS)[number];

export const VERDICTS = ['approve', 'request_changes'] as const;
export type Verdict = (typeof VERDICTS)[number];

export const PROBLEM_CODES = [
  'VALIDATION_FAILED',
  'UNAUTHENTICATED',
  'INVALID_CREDENTIALS',
  'PASSWORD_CHANGE_REQUIRED',
  'FORBIDDEN',
  'CSRF_FAILED',
  'NOT_FOUND',
  'VERSION_CONFLICT',
  'EMAIL_TAKEN',
  'INVALID_TRANSITION',
  'INVALID_REVIEWER',
  'RATE_LIMITED',
  'INTERNAL',
] as const;
export type ProblemCode = (typeof PROBLEM_CODES)[number];

export type ReasonCode =
  'NOT_AUTHOR' | 'SELF_REVIEW' | 'NOT_LEAD' | 'NOT_REVIEWER' | 'NOT_CREATOR' | 'INVALID_TRANSITION';
