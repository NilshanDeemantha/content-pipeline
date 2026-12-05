'use client';
import { useState, type ReactNode } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { createItemSchema, type ItemDetailDto } from '@upview/shared';
import { useReviewers } from '@/lib/mutations';

type Base = { open: boolean; onClose: () => void };

export function ConfirmDialog({
  open,
  onClose,
  title,
  children,
  confirmLabel,
  danger,
  onConfirm,
}: Base & {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>{children}</DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" color={danger ? 'error' : 'primary'} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function NewCampaignDialog({
  open,
  onClose,
  onCreate,
}: Base & { onCreate: (v: { title: string; description: string; assetUrl: string }) => void }) {
  const [v, setV] = useState({ title: '', description: '', assetUrl: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = () => {
    const r = createItemSchema.safeParse(v);
    if (!r.success) {
      setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    onCreate(r.data);
    setV({ title: '', description: '', assetUrl: '' });
    setErrors({});
    onClose();
  };
  const f = (k: keyof typeof v, label: string, extra = {}) => (
    <TextField
      label={label}
      value={v[k]}
      onChange={(e) => setV({ ...v, [k]: e.target.value })}
      error={!!errors[k]}
      helperText={errors[k]}
      fullWidth
      margin="dense"
      {...extra}
    />
  );
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>New campaign</DialogTitle>
      <DialogContent>
        {f('title', 'Title', { autoFocus: true, required: true })}
        {f('description', 'Description', { multiline: true, minRows: 3 })}
        {f('assetUrl', 'Asset URL', { required: true, placeholder: 'https://…' })}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={submit}>
          Create draft
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** Reviewer picker for submit and change_reviewer. */
export function ReviewerDialog({
  open,
  onClose,
  item,
  mode,
  onPick,
}: Base & {
  item: ItemDetailDto;
  mode: 'submit' | 'change';
  onPick: (reviewerId: number) => void;
}) {
  const reviewers = useReviewers();
  const [id, setId] = useState<number | ''>('');
  const options = (reviewers.data ?? []).filter(
    (r) => r.id !== item.author.id && r.id !== item.reviewer?.id,
  );
  const assignedApproved = item.reviewers.some((r) => r.assigned && r.verdict === 'approve');
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{mode === 'submit' ? 'Submit for review' : 'Change reviewer'}</DialogTitle>
      <DialogContent>
        {mode === 'change' && assignedApproved && (
          <p role="alert" style={{ marginTop: 0 }}>
            {item.reviewer?.name} has already approved. If you reassign, the campaign moves to
            Partially approved until the new reviewer approves.
          </p>
        )}
        <TextField
          select
          fullWidth
          margin="dense"
          label="Reviewer"
          value={id}
          onChange={(e) => setId(Number(e.target.value))}
        >
          {options.map((r) => (
            <MenuItem key={r.id} value={r.id}>
              {r.name}
            </MenuItem>
          ))}
        </TextField>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          disabled={id === ''}
          onClick={() => {
            if (id !== '') onPick(id);
            onClose();
          }}
        >
          {mode === 'submit' ? 'Submit' : 'Change reviewer'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function CommentDialog({
  open,
  onClose,
  title,
  required,
  confirmLabel,
  onConfirm,
}: Base & {
  title: string;
  required: boolean;
  confirmLabel: string;
  onConfirm: (comment: string) => void;
}) {
  const [c, setC] = useState('');
  const bad = required && !c.trim();
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <TextField
          autoFocus
          fullWidth
          multiline
          minRows={3}
          margin="dense"
          label={required ? 'Comment (required)' : 'Comment (optional)'}
          value={c}
          onChange={(e) => setC(e.target.value)}
          slotProps={{ htmlInput: { maxLength: 1000 } }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          disabled={bad}
          onClick={() => {
            onConfirm(c.trim());
            setC('');
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function ActionConflictDialog({
  open,
  onClose,
  latest,
}: Base & { latest: ItemDetailDto | null }) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>This campaign changed</DialogTitle>
      <DialogContent>
        Someone else updated {latest?.code ?? 'it'} while you were looking. Nothing was applied.
        {latest && ` It is now ${latest.status.replace(/_/g, ' ')}.`}
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={onClose}>
          Show latest
        </Button>
      </DialogActions>
    </Dialog>
  );
}

type Fields = { title: string; description: string; assetUrl: string };
export function EditConflictDialog({
  open,
  onClose,
  mine,
  latest,
  canOverwrite,
  onUseLatest,
  onOverwrite,
}: Base & {
  mine: Fields;
  latest: Fields;
  canOverwrite: boolean;
  onUseLatest: () => void;
  onOverwrite: () => void;
}) {
  const col = (label: string, f: Fields) => (
    <div style={{ flex: 1, minWidth: 0 }}>
      <b>{label}</b>
      {(['title', 'description', 'assetUrl'] as const).map((k) => (
        <p
          key={k}
          style={{
            overflowWrap: 'anywhere',
            background:
              f[k] !== (label === 'Yours' ? latest : mine)[k] ? 'rgba(245,158,11,.18)' : undefined,
          }}
        >
          <small>{k}</small>
          <br />
          {f[k] || '—'}
        </p>
      ))}
    </div>
  );
  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Edited elsewhere</DialogTitle>
      <DialogContent>
        <div style={{ display: 'flex', gap: 24 }}>
          {col('Yours', mine)}
          {col('Latest', latest)}
        </div>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Keep editing</Button>
        <Button onClick={onUseLatest}>Use latest</Button>
        {canOverwrite && (
          <Button variant="contained" color="warning" onClick={onOverwrite}>
            Overwrite with mine
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
