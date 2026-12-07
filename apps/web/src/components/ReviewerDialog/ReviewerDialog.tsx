'use client';
import { Button } from '@/components/Button';
import { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import type { ItemDetailDto } from '@upview/shared';
import { useReviewers } from '@/lib/mutations';
import { Warning } from './styles';

type Base = { open: boolean; onClose: () => void };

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
  // Every way out clears the pick, so the next opening never starts on a stale (or hidden) reviewer.
  const close = () => {
    setId('');
    onClose();
  };
  // Changing must pick someone new; submitting a withdrawn draft may go back to the same reviewer.
  const options = (reviewers.data ?? []).filter(
    (r) => r.id !== item.author.id && (mode === 'submit' || r.id !== item.reviewer?.id),
  );
  const assignedApproved = item.reviewers.some((r) => r.assigned && r.verdict === 'approve');
  return (
    <Dialog open={open} onClose={close} maxWidth="xs" fullWidth>
      <DialogTitle>{mode === 'submit' ? 'Submit for review' : 'Change reviewer'}</DialogTitle>
      <DialogContent>
        {mode === 'change' && assignedApproved && (
          <Warning role="alert">
            {item.reviewer?.name} has already approved. If you reassign, the campaign moves to
            Partially approved until the new reviewer approves.
          </Warning>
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
        <Button onClick={close}>Cancel</Button>
        <Button
          variant="primary"
          disabled={id === ''}
          onClick={() => {
            if (id !== '') onPick(id);
            close();
          }}
        >
          {mode === 'submit' ? 'Submit' : 'Change reviewer'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
