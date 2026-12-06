'use client';
import { Button } from '@/components/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import type { ItemDetailDto } from '@upview/shared';

type Base = { open: boolean; onClose: () => void };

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
        <Button variant="primary" onClick={onClose}>
          Show latest
        </Button>
      </DialogActions>
    </Dialog>
  );
}
