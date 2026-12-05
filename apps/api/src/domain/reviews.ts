import type { Verdict } from '@upview/shared';

export type ReviewRow = { reviewerId: number; verdict: Verdict; createdAt: Date };

/** Only each reviewer's latest review counts. */
export function latestVerdicts(reviews: ReviewRow[]): Map<number, Verdict> {
  const latest = new Map<number, { verdict: Verdict; at: number }>();
  for (const r of reviews) {
    const prev = latest.get(r.reviewerId);
    if (!prev || r.createdAt.getTime() >= prev.at)
      latest.set(r.reviewerId, { verdict: r.verdict, at: r.createdAt.getTime() });
  }
  return new Map([...latest].map(([id, v]) => [id, v.verdict]));
}

export function computeReviewStatus(
  reviewerId: number,
  latest: Map<number, Verdict>,
): { status: 'approved' | 'partially_approved' | 'in_review'; missing: number[] } {
  const verdicts = [...latest.entries()];
  const open = verdicts.filter(([, v]) => v === 'request_changes').map(([id]) => id);
  const assignedApproved = latest.get(reviewerId) === 'approve';
  const missing = [
    ...(assignedApproved ? [] : [reviewerId]),
    ...open.filter((id) => id !== reviewerId),
  ];
  if (assignedApproved && open.length === 0) return { status: 'approved', missing };
  const anyApproval = verdicts.some(([, v]) => v === 'approve');
  return { status: anyApproval ? 'partially_approved' : 'in_review', missing };
}
