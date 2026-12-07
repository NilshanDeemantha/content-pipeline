import { describe, expect, it } from 'vitest';
import { auditRevisions, revisionAfter } from './revision';

const T = (toStatus: 'in_review' | 'draft' | 'changes_requested' | 'approved' | 'published') => ({
  type: 'transition',
  toStatus,
});
const EDIT = { type: 'edit', toStatus: null };
const REVIEW = (toStatus: 'approved' | 'changes_requested') => ({ type: 'review', toStatus });

describe('revisionAfter', () => {
  it('first submit is v1, even after edits to the draft', () => {
    expect(revisionAfter({ revision: 0, edited: true }, 'submit')).toEqual({
      revision: 1,
      edited: false,
    });
  });
  it('resubmitting changed content starts a new version', () => {
    expect(revisionAfter({ revision: 1, edited: true }, 'resubmit')).toEqual({
      revision: 2,
      edited: false,
    });
  });
  it('resubmitting unchanged content keeps the version', () => {
    expect(revisionAfter({ revision: 2, edited: false }, 'submit')).toEqual({
      revision: 2,
      edited: false,
    });
  });
  it('reviews, publishing and reviewer changes leave it alone', () => {
    for (const a of [
      'approve',
      'request_changes',
      'publish',
      'withdraw',
      'change_reviewer',
    ] as const)
      expect(revisionAfter({ revision: 1, edited: true }, a)).toBeNull();
  });
});

describe('auditRevisions', () => {
  it('replays the trail', () => {
    expect(
      auditRevisions([
        T('draft'), // created
        EDIT, // draft edits before the first submit
        T('in_review'), // v1
        REVIEW('changes_requested'),
        EDIT,
        T('in_review'), // v2
        T('draft'), // withdrawn
        T('in_review'), // no edits: still v2
        REVIEW('approved'),
        T('published'),
      ]),
    ).toEqual([1, 1, 1, 1, 1, 2, 2, 2, 2, 2]);
  });
});
