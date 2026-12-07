'use client';
import { Button } from '@/components/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import { Column, Columns, Value } from './styles';

type Base = { open: boolean; onClose: () => void };

type Fields = { title: string; description: string; assetUrls: string[] };
const LABEL = { title: 'title', description: 'description', assetUrls: 'assets' } as const;
const show = (v: string | string[]) =>
  Array.isArray(v) ? v.map((u) => u.split('/').pop()).join(', ') : v;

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
    <Column>
      <b>{label}</b>
      {(['title', 'description', 'assetUrls'] as const).map((k) => (
        <Value key={k} changed={show(f[k]) !== show((label === 'Yours' ? latest : mine)[k])}>
          <small>{LABEL[k]}</small>
          <br />
          {show(f[k]) || '—'}
        </Value>
      ))}
    </Column>
  );
  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Edited elsewhere</DialogTitle>
      <DialogContent>
        <Columns>
          {col('Yours', mine)}
          {col('Latest', latest)}
        </Columns>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Keep editing</Button>
        <Button onClick={onUseLatest}>Use latest</Button>
        {canOverwrite && (
          <Button variant="warning" onClick={onOverwrite}>
            Overwrite with mine
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
