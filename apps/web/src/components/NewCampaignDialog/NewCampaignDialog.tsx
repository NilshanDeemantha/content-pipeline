'use client';
import { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import { createItemSchema } from '@upview/shared';
import { Attachments } from '@/components/Attachments';
import { Button } from '@/components/Button';

type Base = { open: boolean; onClose: () => void };

export function NewCampaignDialog({
  open,
  onClose,
  onCreate,
}: Base & { onCreate: (v: { title: string; description: string; assetUrls: string[] }) => void }) {
  const [v, setV] = useState<{ title: string; description: string; assetUrls: string[] }>({
    title: '',
    description: '',
    assetUrls: [],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = () => {
    const r = createItemSchema.safeParse(v);
    if (!r.success) {
      setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    onCreate(r.data);
    setV({ title: '', description: '', assetUrls: [] });
    setErrors({});
    onClose();
  };
  const f = (k: 'title' | 'description', label: string, extra = {}) => (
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
        <Attachments
          value={v.assetUrls}
          onChange={(assetUrls) => setV({ ...v, assetUrls })}
          error={errors.assetUrls}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={submit}>
          Create draft
        </Button>
      </DialogActions>
    </Dialog>
  );
}
