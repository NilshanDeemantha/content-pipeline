'use client';
import { Button } from '@/components/Button';
import { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';

type Base = { open: boolean; onClose: () => void };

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
  // Approve and Request changes share this dialog: a cancelled note must not carry over.
  const close = () => {
    setC('');
    onClose();
  };
  return (
    <Dialog open={open} onClose={close} maxWidth="xs" fullWidth>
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
        <Button onClick={close}>Cancel</Button>
        <Button
          variant="primary"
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
