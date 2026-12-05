'use client';
import { useState } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';

/** Shown once: the password exists nowhere else in readable form. */
export function TempPasswordDialog({
  data,
  onClose,
}: {
  data: { name: string; email: string; password: string } | null;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <Dialog open={!!data} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Temporary password for {data?.name}</DialogTitle>
      <DialogContent>
        <p role="alert" style={{ marginTop: 0 }}>
          Copy it now. It is shown only once. {data?.name} must change it when signing in as{' '}
          {data?.email}.
        </p>
        <code
          style={{
            display: 'block',
            padding: 12,
            fontSize: 16,
            border: '1px solid',
            borderRadius: 8,
          }}
        >
          {data?.password}
        </code>
      </DialogContent>
      <DialogActions>
        <Button
          onClick={() => {
            void navigator.clipboard.writeText(data?.password ?? '').then(() => setCopied(true));
          }}
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button
          variant="contained"
          onClick={() => {
            setCopied(false);
            onClose();
          }}
        >
          Done
        </Button>
      </DialogActions>
    </Dialog>
  );
}
