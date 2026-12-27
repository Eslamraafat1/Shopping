export type ErrorCode =
  | 'unauthenticated' | 'forbidden' | 'not_found' | 'invalid' | 'conflict' | 'offer_taken' | 'offer_closed'
  | 'limit_reached' | 'prohibited_item' | 'not_verified' | 'wrong_state' | 'not_holder' | 'same_party' | 'seal_mismatch'
  | 'plan_required' | 'seal_broken' | 'wrong_code' | 'time_reversed' | 'cash_mismatch' | 'too_many_requests' | 'internal';
const statuses: Partial<Record<ErrorCode, number>> = {
  unauthenticated: 401, forbidden: 403, not_found: 404, invalid: 422, prohibited_item: 422, not_verified: 403, plan_required: 403, too_many_requests: 429, internal: 500,
};
export class AppError extends Error {
  readonly status: number;
  constructor(readonly code: ErrorCode, readonly details?: unknown) {
    super(code);
    this.name = 'AppError';
    this.status = statuses[code] ?? 409;
  }
}
