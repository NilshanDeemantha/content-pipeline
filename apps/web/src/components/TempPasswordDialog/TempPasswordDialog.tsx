'use client';
import { Button } from '@/components/Button';
import { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import { Password, Warning } from './styles';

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
        <Warning role="alert">
          Copy it now. It is shown only once. {data?.name} must change it when signing in as{' '}
          {data?.email}.
        </Warning>
        <Password>{data?.password}</Password>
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
          variant="primary"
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
