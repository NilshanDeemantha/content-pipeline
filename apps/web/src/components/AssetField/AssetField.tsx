'use client';
import { useRef, useState } from 'react';
import TextField from '@mui/material/TextField';
import { Upload } from 'lucide-react';
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, UPLOAD_TYPES } from '@upview/shared';
import { AssetPreview } from '@/components/AssetPreview';
import { Button } from '@/components/Button';
import { ApiError, apiFetch } from '@/lib/api';
import { HiddenInput, Root, Row, UploadError } from './styles';

const ACCEPT = Object.keys(UPLOAD_TYPES).join(',');

/** Quick checks so the user hears about a wrong file at once; the server checks again. */
function problem(f: File): string | null {
  if (!(f.type in UPLOAD_TYPES)) return 'Use a PNG, JPG, GIF, WebP, MP4 or WebM file.';
  const max = f.type.startsWith('image/') ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
  return f.size > max ? `This file is over ${max / 1024 / 1024} MB.` : null;
}

export type AssetFieldProps = {
  value: string;
  onChange: (url: string) => void;
  disabled?: boolean;
  error?: string;
  required?: boolean;
};

/** Asset URL field: paste a link, or upload an image / video and the field gets its path. */
export function AssetField({ value, onChange, disabled, error, required }: AssetFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState('');

  async function upload(file: File) {
    const bad = problem(file);
    setUploadError(bad ?? '');
    if (bad) return;
    setBusy(true);
    try {
      const { url } = await apiFetch<{ url: string }>('/uploads', { method: 'POST', file });
      onChange(url);
    } catch (e) {
      setUploadError(e instanceof ApiError ? e.detail : 'Upload failed. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Root>
      <Row>
        <TextField
          label="Asset URL"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          required={required}
          error={!!error}
          helperText={error}
          placeholder="https://… or upload a file"
          fullWidth
        />
        {!disabled && (
          <Button disabled={busy} onClick={() => input.current?.click()} aria-busy={busy}>
            <Upload size={16} /> {busy ? 'Uploading…' : 'Upload'}
          </Button>
        )}
        <HiddenInput
          ref={input}
          type="file"
          accept={ACCEPT}
          aria-label="Upload an image or video"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = ''; // picking the same file again still fires onChange
            if (f) void upload(f);
          }}
        />
      </Row>
      {uploadError && <UploadError role="alert">{uploadError}</UploadError>}
      <AssetPreview url={value} />
    </Root>
  );
}
