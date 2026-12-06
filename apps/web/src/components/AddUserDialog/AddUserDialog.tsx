'use client';
import { Button } from '@/components/Button';
import { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { createUserSchema } from '@upview/shared';
import { ApiError } from '@/lib/api';
import { FormError } from './styles';

export function AddUserDialog({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (v: { name: string; email: string; role: 'creator' | 'reviewer' }) => Promise<void>;
}) {
  const [v, setV] = useState({ name: '', email: '', role: 'creator' as 'creator' | 'reviewer' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const r = createUserSchema.safeParse(v);
    if (!r.success) {
      setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setBusy(true);
    try {
      await onCreate(r.data);
      setV({ name: '', email: '', role: 'creator' });
      setErrors({});
    } catch (e) {
      if (e instanceof ApiError && e.code === 'EMAIL_TAKEN')
        setErrors({ email: 'That email is already in use' });
      else setErrors({ form: 'Could not create the user. Try again.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Add user</DialogTitle>
      <DialogContent>
        <TextField
          autoFocus
          fullWidth
          margin="dense"
          label="Name"
          value={v.name}
          error={!!errors.name}
          helperText={errors.name}
          onChange={(e) => setV({ ...v, name: e.target.value })}
        />
        <TextField
          fullWidth
          margin="dense"
          label="Email"
          type="email"
          value={v.email}
          error={!!errors.email}
          helperText={errors.email}
          onChange={(e) => setV({ ...v, email: e.target.value })}
        />
        <TextField
          select
          fullWidth
          margin="dense"
          label="Role"
          value={v.role}
          onChange={(e) => setV({ ...v, role: e.target.value as 'creator' | 'reviewer' })}
        >
          <MenuItem value="creator">Creator</MenuItem>
          <MenuItem value="reviewer">Reviewer</MenuItem>
        </TextField>
        {errors.form && <FormError role="alert">{errors.form}</FormError>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" disabled={busy} onClick={() => void submit()}>
          Create user
        </Button>
      </DialogActions>
    </Dialog>
  );
}
