'use client';
import { useState } from 'react';
import type { AuditDto, ItemDetailDto } from '@upview/shared';
import { Avatar } from '@/components/Avatar';
import { StatusPill } from '@/components/StatusPill';
import {
  Bubble,
  Chevron,
  Event,
  Line,
  Move,
  MoveArrow,
  NewPill,
  Node,
  Timeline,
  Toggle,
  Verb,
  VersionChip,
  When,
} from './styles';

function verb(a: AuditDto): string {
  if (a.type === 'edit') return `edited ${Object.keys(a.changes ?? {}).join(', ')}`;
  if (a.type === 'assign') return 'changed the reviewer';
  if (a.type === 'review')
    return a.toStatus === 'changes_requested' ? 'requested changes' : 'approved';
  if (a.fromStatus === null) return 'created the campaign';
  if (a.toStatus === 'deleted') return 'deleted the draft';
  if (a.toStatus === 'published') return 'published';
  if (a.toStatus === 'draft') return 'withdrew to draft';
  return a.fromStatus === 'changes_requested' ? 'resubmitted for review' : 'submitted for review';
}

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

/** The item's audit history, newest first, in a section that folds away. */
export function AuditTimeline({ audit }: { audit: ItemDetailDto['audit'] }) {
  const [open, setOpen] = useState(true);
  return (
    <section aria-label="Audit history">
      <Toggle variant="unstyled" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Chevron size={16} open={open} aria-hidden="true" />
        Audit history ({audit.length} events)
      </Toggle>
      {open && (
        <Timeline>
          {audit
            .slice()
            .reverse()
            .map((a) => {
              const moved = a.toStatus !== null && a.fromStatus !== a.toStatus;
              const reviewer = a.changes?.reviewer;
              return (
                <Event key={a.id}>
                  <Node status={a.type === 'edit' || a.type === 'assign' ? null : a.toStatus} />
                  <Line>
                    <Avatar name={a.actor.name} />
                    <b>{a.actor.name}</b>
                    <Verb>{verb(a)}</Verb>
                    <VersionChip>v{a.revision}</VersionChip>
                    <When dateTime={a.createdAt}>{when(a.createdAt)}</When>
                  </Line>
                  {moved && (
                    <Move>
                      {a.fromStatus ? (
                        <StatusPill status={a.fromStatus} dot={false} />
                      ) : (
                        <NewPill>New</NewPill>
                      )}
                      <MoveArrow size={14} aria-label="to" />
                      <StatusPill status={a.toStatus!} dot={false} />
                    </Move>
                  )}
                  {reviewer && (
                    <Verb as="div">
                      {reviewer.from
                        ? `${reviewer.from} → ${reviewer.to}`
                        : `Assigned ${reviewer.to}`}
                    </Verb>
                  )}
                  {a.comment && <Bubble>“{a.comment}”</Bubble>}
                </Event>
              );
            })}
        </Timeline>
      )}
    </section>
  );
}
