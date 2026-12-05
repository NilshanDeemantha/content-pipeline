import { describe, expect, it } from 'vitest';
import type { Verdict } from '@upview/shared';
import { computeReviewStatus, latestVerdicts, type ReviewRow } from './reviews';

const ASSIGNED = 3;
const r = (reviewerId: number, verdict: Verdict, t: number): ReviewRow => ({
  reviewerId,
  verdict,
  createdAt: new Date(2026, 0, 1, 0, 0, t),
});
const status = (reviews: ReviewRow[], assigned = ASSIGNED) =>
  computeReviewStatus(assigned, latestVerdicts(reviews));

describe('computeReviewStatus', () => {
  it('is approved when the assigned reviewer approved and nobody has open changes', () => {
    expect(status([r(ASSIGNED, 'approve', 1)])).toEqual({ status: 'approved', missing: [] });
  });
  it('is partially approved with the assigned reviewer missing when only another approved', () => {
    expect(status([r(4, 'approve', 1)])).toEqual({
      status: 'partially_approved',
      missing: [ASSIGNED],
    });
  });
  it('is partially approved when another reviewer has open changes', () => {
    expect(status([r(ASSIGNED, 'approve', 1), r(4, 'request_changes', 2)])).toEqual({
      status: 'partially_approved',
      missing: [4],
    });
  });
  it('uses only the latest verdict of each reviewer', () => {
    expect(
      status([r(4, 'request_changes', 1), r(4, 'approve', 2), r(ASSIGNED, 'approve', 3)]).status,
    ).toBe('approved');
    expect(
      status([r(4, 'approve', 1), r(4, 'request_changes', 2), r(ASSIGNED, 'approve', 3)]).status,
    ).toBe('partially_approved');
  });
  it('moves to partially approved when the reviewer changes after the old one approved', () => {
    expect(status([r(ASSIGNED, 'approve', 1)], 5)).toEqual({
      status: 'partially_approved',
      missing: [5],
    });
  });
  it('stays approved when the new reviewer had already approved', () => {
    expect(status([r(ASSIGNED, 'approve', 1), r(5, 'approve', 2)], 5).status).toBe('approved');
  });
  it('is in review with no reviews', () => {
    expect(status([])).toEqual({ status: 'in_review', missing: [ASSIGNED] });
  });
  it('lists the assigned reviewer once when they hold the open change request', () => {
    expect(status([r(ASSIGNED, 'request_changes', 1)]).missing).toEqual([ASSIGNED]);
  });
});
