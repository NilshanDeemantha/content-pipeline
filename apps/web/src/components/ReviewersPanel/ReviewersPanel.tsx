'use client';
import type { ItemDetailDto } from '@upview/shared';
import { Avatar } from '@/components/Avatar';
import { Heading, Needs, Row, Verdict } from './styles';

/** Who reviewed, their latest verdict, and who is still needed (GitHub-style sidebar). */
export function ReviewersPanel({ item }: { item: ItemDetailDto }) {
  return (
    <section aria-label="Reviewers">
      <Heading>Reviewers</Heading>
      {item.reviewers.length === 0 && <Needs>No reviewer assigned yet.</Needs>}
      {item.reviewers.map((r) => (
        <Row key={r.id}>
          <Avatar name={r.name} />
          {r.name}
          <Verdict verdict={r.verdict}>
            {r.verdict === 'approve'
              ? 'Approved'
              : r.verdict === 'request_changes'
                ? 'Requested changes'
                : 'Waiting'}
            {!r.assigned && ' (no longer assigned)'}
          </Verdict>
        </Row>
      ))}
      {item.missing.length > 0 && (
        <Needs>Needs: {item.missing.map((m) => m.name).join(', ')}</Needs>
      )}
    </section>
  );
}
