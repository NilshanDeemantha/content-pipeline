'use client';
import { useEffect, useRef, useState } from 'react';
import Button from '@mui/material/Button';
import Drawer from '@mui/material/Drawer';
import TextField from '@mui/material/TextField';
import { ApiError } from '@/lib/api';
import { relativeTime } from '@/lib/format';
import { useEditItem, useItemAction, useItemDetail } from '@/lib/mutations';
import type { ActionBody, ActionName, ItemDetailDto } from '@upview/shared';
import {
  ActionConflictDialog,
  CommentDialog,
  ConfirmDialog,
  EditConflictDialog,
  ReviewerDialog,
} from './dialogs/Dialogs';
import { Avatar, IdChip, StatusPill } from './ui';

const LABEL: Record<ActionName, string> = {
  submit: 'Submit for review',
  approve: 'Approve',
  request_changes: 'Request changes',
  resubmit: 'Resubmit',
  withdraw: 'Withdraw to Draft',
  change_reviewer: 'Change reviewer',
  publish: 'Publish',
  delete: 'Delete draft',
};
const REASON_TEXT: Record<string, string> = {
  SELF_REVIEW: "You can't review your own campaign",
  NOT_LEAD: 'Only the Brand Lead can publish',
};

type Fields = { title: string; description: string; assetUrl: string };
const fieldsOf = (d: ItemDetailDto): Fields => ({
  title: d.title,
  description: d.description,
  assetUrl: d.assetUrl,
});

export function ItemDrawer({ id, onClose }: { id: number; onClose: () => void }) {
  const q = useItemDetail(id);
  const act = useItemAction();
  const edit = useEditItem();
  const d = q.data;

  const [draft, setDraft] = useState<Fields | null>(null);
  const [dialog, setDialog] = useState<null | ActionName | 'discard' | 'close'>(null);
  const [conflict, setConflict] = useState<
    null | { kind: 'action' } | { kind: 'edit'; mine: Fields }
  >(null);

  // What the form was last in sync with. A live update must not wipe edits in progress, and Save must
  // be checked against THIS version so a concurrent change is reported instead of silently overwritten.
  const base = useRef<{ id: number; version: number; fields: Fields } | null>(null);
  const draftRef = useRef<Fields | null>(null);
  draftRef.current = draft;
  useEffect(() => {
    if (!d) return;
    const next = fieldsOf(d);
    const cur = draftRef.current;
    const b = base.current;
    const same = (x: Fields, y: Fields) => JSON.stringify(x) === JSON.stringify(y);
    // In sync with the old base (untouched) or already equal to the new copy (our own save landed).
    const clean = !cur || !b || b.id !== d.id || same(cur, b.fields) || same(cur, next);
    if (!clean) return;
    base.current = { id: d.id, version: d.version, fields: next };
    setDraft(next);
  }, [d?.id, d?.version]);
  const rebase = (latest: ItemDetailDto) => {
    base.current = { id: latest.id, version: latest.version, fields: fieldsOf(latest) };
    setDraft(fieldsOf(latest));
  };

  if (q.isError) {
    const gone = q.error instanceof ApiError && q.error.code === 'NOT_FOUND';
    return (
      <Drawer anchor="right" open onClose={onClose}>
        <div style={{ padding: 24, width: 360 }}>
          <h2>{gone ? 'Campaign not found' : 'Couldn’t load campaign'}</h2>
          <p>
            {gone
              ? 'It may have been deleted, or it is another creator’s draft.'
              : 'Check your connection and try again.'}
          </p>
          <Button onClick={onClose}>Close</Button>
        </div>
      </Drawer>
    );
  }
  if (!d || !draft)
    return (
      <Drawer anchor="right" open onClose={onClose}>
        <div style={{ padding: 24, width: 360 }}>Loading…</div>
      </Drawer>
    );

  const can = (a: string) => d.allowedActions.find((x) => x.action === a);
  const editable = !!can('edit')?.allowed;
  const dirty = !!base.current && JSON.stringify(draft) !== JSON.stringify(base.current.fields);
  const run = (body: ActionBody) =>
    act.mutate(
      { item: d, body },
      {
        onError: (e) =>
          e instanceof ApiError && e.code === 'VERSION_CONFLICT' && setConflict({ kind: 'action' }),
      },
    );
  const save = (overwrite = false) =>
    edit.mutate(
      {
        item: overwrite || !base.current ? d : { ...d, version: base.current.version },
        fields: draft,
        overwrite,
      },
      {
        onError: (e) =>
          e instanceof ApiError &&
          e.code === 'VERSION_CONFLICT' &&
          setConflict({ kind: 'edit', mine: draft }),
      },
    );
  const tryClose = () => (dirty ? setDialog('close') : onClose());
  const v = d.version;

  // Disabled buttons only where the reason teaches something: own review, or publish on an approved item.
  const showDisabled = (reason?: string) =>
    (reason === 'SELF_REVIEW' && (d.status === 'in_review' || d.status === 'partially_approved')) ||
    (reason === 'NOT_LEAD' && d.status === 'approved');
  const actions = d.allowedActions.filter(
    (a): a is typeof a & { action: ActionName } =>
      a.action !== 'edit' && (a.allowed || showDisabled(a.reason)),
  );

  return (
    <Drawer
      anchor="right"
      open
      onClose={tryClose}
      slotProps={{ paper: { sx: { width: { xs: '100%', sm: 520 } } } }}
    >
      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <IdChip>{d.code}</IdChip>
          <StatusPill status={d.status} />
          <span style={{ flex: 1 }} />
          <Button onClick={tryClose}>Close</Button>
        </div>

        <TextField
          label="Title"
          value={draft.title}
          disabled={!editable}
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
        />
        <TextField
          label="Description"
          multiline
          minRows={3}
          value={draft.description}
          disabled={!editable}
          onChange={(e) => setDraft({ ...draft, description: e.target.value })}
        />
        <TextField
          label="Asset URL"
          value={draft.assetUrl}
          disabled={!editable}
          onChange={(e) => setDraft({ ...draft, assetUrl: e.target.value })}
        />
        {!editable && (
          <small>Locked: only the author can edit, and only in Draft or Changes requested.</small>
        )}
        {editable && (
          <div style={{ display: 'flex', gap: 8 }}>
            <Button variant="contained" disabled={!dirty || edit.isPending} onClick={() => save()}>
              Save
            </Button>
            <Button disabled={!dirty} onClick={() => rebase(d)}>
              Discard
            </Button>
          </div>
        )}

        <section aria-label="Reviewers">
          <h3 style={{ margin: '8px 0' }}>Reviewers</h3>
          {d.reviewers.length === 0 && <small>No reviewer assigned yet.</small>}
          {d.reviewers.map((r) => (
            <div
              key={r.id}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0' }}
            >
              <Avatar name={r.name} />
              {r.name}
              <small>
                {r.verdict === 'approve'
                  ? 'Approved'
                  : r.verdict === 'request_changes'
                    ? 'Requested changes'
                    : 'Waiting'}
                {!r.assigned && ' (no longer assigned)'}
              </small>
            </div>
          ))}
          {d.missing.length > 0 && <small>Needs: {d.missing.map((m) => m.name).join(', ')}</small>}
        </section>

        <section aria-label="Actions" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {actions.map((a) => (
            <Button
              key={a.action}
              variant={a.action === 'delete' ? 'outlined' : 'contained'}
              color={a.action === 'delete' ? 'error' : 'primary'}
              disabled={!a.allowed || dirty}
              title={
                a.allowed
                  ? dirty
                    ? 'Save or discard your edits first'
                    : undefined
                  : REASON_TEXT[a.reason ?? '']
              }
              onClick={() => {
                if (a.action === 'resubmit' || a.action === 'withdraw' || a.action === 'publish')
                  run({ action: a.action, expectedVersion: v });
                else setDialog(a.action);
              }}
            >
              {LABEL[a.action]}
            </Button>
          ))}
        </section>

        <section aria-label="History">
          <h3 style={{ margin: '8px 0' }}>History</h3>
          <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
            {d.audit.map((a) => (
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
                <small>{relativeTime(a.createdAt)}</small>
                {a.comment && <div style={{ opacity: 0.8 }}>“{a.comment}”</div>}
              </li>
            ))}
          </ol>
        </section>
      </div>

      <ReviewerDialog
        open={dialog === 'submit' || dialog === 'change_reviewer'}
        onClose={() => setDialog(null)}
        item={d}
        mode={dialog === 'submit' ? 'submit' : 'change'}
        onPick={(reviewerId) =>
          run({
            action: dialog === 'submit' ? 'submit' : 'change_reviewer',
            expectedVersion: v,
            reviewerId,
          })
        }
      />
      <CommentDialog
        open={dialog === 'approve' || dialog === 'request_changes'}
        onClose={() => setDialog(null)}
        title={dialog === 'approve' ? 'Approve' : 'Request changes'}
        required={dialog === 'request_changes'}
        confirmLabel={dialog === 'approve' ? 'Approve' : 'Request changes'}
        onConfirm={(comment) =>
          dialog === 'request_changes'
            ? run({ action: 'request_changes', expectedVersion: v, comment })
            : run({ action: 'approve', expectedVersion: v, ...(comment ? { comment } : {}) })
        }
      />
      <ConfirmDialog
        open={dialog === 'delete'}
        onClose={() => setDialog(null)}
        title={`Delete ${d.code}?`}
        confirmLabel="Delete draft"
        danger
        onConfirm={() => {
          setDialog(null);
          run({ action: 'delete', expectedVersion: v });
          onClose();
        }}
      >
        The draft disappears from the board. This can’t be undone from the app.
      </ConfirmDialog>
      <ConfirmDialog
        open={dialog === 'close'}
        onClose={() => setDialog(null)}
        title="Discard your changes?"
        confirmLabel="Discard"
        danger
        onConfirm={() => {
          setDialog(null);
          onClose();
        }}
      >
        You have unsaved edits.
      </ConfirmDialog>
      <ActionConflictDialog
        open={conflict?.kind === 'action'}
        onClose={() => setConflict(null)}
        latest={d}
      />
      {conflict?.kind === 'edit' && (
        <EditConflictDialog
          open
          onClose={() => setConflict(null)}
          mine={conflict.mine}
          latest={fieldsOf(d)}
          canOverwrite={editable}
          onUseLatest={() => {
            rebase(d);
            setConflict(null);
          }}
          onOverwrite={() => {
            save(true);
            setConflict(null);
          }}
        />
      )}
    </Drawer>
  );
}
