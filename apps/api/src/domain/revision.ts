import type { ActionName, Status } from '@upview/shared';

/**
 * The content version people see. Only content counts: the first submit is v1, and a later submit
 * starts a new version only if the content was edited since the previous submit. Reviews,
 * publishing and reviewer changes never move it.
 */
export function revisionAfter(
  item: { revision: number; edited: boolean },
  action: ActionName,
): { revision: number; edited: boolean } | null {
  if (action !== 'submit' && action !== 'resubmit') return null;
  const bump = item.revision === 0 || item.edited;
  return { revision: bump ? item.revision + 1 : item.revision, edited: false };
}

/** Never-submitted drafts are shown as the v1 they will become. */
export const shownRevision = (revision: number) => Math.max(revision, 1);

/** The revision each audit event belongs to, replaying the same rule over the trail (oldest first). */
export function auditRevisions(audit: { type: string; toStatus: Status | null }[]): number[] {
  let state = { revision: 0, edited: false };
  return audit.map((a) => {
    if (a.type === 'edit') state = { ...state, edited: true };
    if (a.type === 'transition' && a.toStatus === 'in_review')
      state = revisionAfter(state, 'submit')!;
    return shownRevision(state.revision);
  });
}
