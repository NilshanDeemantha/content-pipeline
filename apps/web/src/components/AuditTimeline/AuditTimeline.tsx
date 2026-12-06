'use client';
import type { ItemDetailDto } from '@upview/shared';
import { relativeTime } from '@/lib/format';
import { Comment, Heading, List, When } from './styles';

/** The item's audit history, oldest first. */
export function AuditTimeline({ audit }: { audit: ItemDetailDto['audit'] }) {
  return (
    <section aria-label="History">
      <Heading>History</Heading>
      <List>
        {audit.map((a) => (
          <li key={a.id}>
            <b>{a.actor.name}</b>{' '}
            {a.type === 'edit'
              ? `edited ${Object.keys(a.changes ?? {}).join(', ')}`
              : a.type === 'review'
                ? a.toStatus && a.comment !== null && a.toStatus === 'changes_requested'
                  ? 'requested changes'
                  : 'reviewed'
                : a.toStatus
                  ? `moved to ${a.toStatus.replace(/_/g, ' ')}`
                  : 'updated'}
            {a.changes?.reviewer &&
              ` (reviewer ${a.changes.reviewer.from ? `${a.changes.reviewer.from} → ` : ''}${a.changes.reviewer.to})`}{' '}
            <When>{relativeTime(a.createdAt)}</When>
            {a.comment && <Comment>“{a.comment}”</Comment>}
          </li>
        ))}
      </List>
    </section>
  );
}
