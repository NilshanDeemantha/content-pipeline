'use client';
import { useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { MAX_ASSETS, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, UPLOAD_TYPES } from '@upview/shared';
import { AssetPreview } from '@/components/AssetPreview';
import { ApiError, apiFetch } from '@/lib/api';
import {
  AddButton,
  Empty,
  ErrorText,
  Grid,
  Head,
  HiddenInput,
  Hint,
  Label,
  Remove,
  Root,
  Tile,
} from './styles';

const ACCEPT = Object.keys(UPLOAD_TYPES).join(',');

/** Quick checks so the user hears about a wrong file at once; the server checks again. */
function problem(f: File): string | null {
  if (!(f.type in UPLOAD_TYPES)) return `${f.name}: use a PNG, JPG, GIF, WebP, MP4 or WebM file.`;
  const max = f.type.startsWith('image/') ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
  return f.size > max ? `${f.name} is over ${max / 1024 / 1024} MB.` : null;
}

export type AttachmentsProps = {
  value: string[];
  onChange: (urls: string[]) => void;
  disabled?: boolean;
  error?: string;
};

/** The campaign's 1–3 image / video files: previews, remove buttons and an upload button. */
export function Attachments({ value, onChange, disabled, error }: AttachmentsProps) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const room = MAX_ASSETS - value.length;

  async function add(files: File[]) {
    const picked = files.slice(0, room);
    const bad = picked.map(problem).find(Boolean);
    if (bad) return setUploadError(bad);
    setUploadError(files.length > room ? `Only ${MAX_ASSETS} files per campaign.` : '');
    setBusy(true);
    const urls: string[] = [];
    try {
      for (const file of picked)
        urls.push((await apiFetch<{ url: string }>('/uploads', { method: 'POST', file })).url);
    } catch (e) {
      setUploadError(e instanceof ApiError ? e.detail : 'Upload failed. Try again.');
    } finally {
      if (urls.length) onChange([...value, ...urls]);
      setBusy(false);
    }
  }

  return (
    <Root>
      <Head>
        <Label>Assets</Label>
        <Hint>
          {value.length}/{MAX_ASSETS} · images up to 10 MB, videos up to 50 MB
        </Hint>
      </Head>
      {value.length > 0 ? (
        <Grid single={value.length === 1}>
          {value.map((url, i) => (
            <Tile key={`${i}-${url}`}>
              <AssetPreview url={url} />
              {!disabled && (
                <Remove
                  size="sm"
                  iconOnly
                  aria-label={`Remove file ${i + 1}`}
                  onClick={() => onChange(value.filter((_, j) => j !== i))}
                >
                  <X size={14} />
                </Remove>
              )}
            </Tile>
          ))}
        </Grid>
      ) : (
        disabled && <Empty>No files.</Empty>
      )}
      {!disabled && room > 0 && (
        <AddButton disabled={busy} aria-busy={busy} onClick={() => input.current?.click()}>
          <Upload size={16} /> {busy ? 'Uploading…' : 'Add image or video'}
        </AddButton>
      )}
      {(uploadError || error) && <ErrorText role="alert">{uploadError || error}</ErrorText>}
      <HiddenInput
        ref={input}
        type="file"
        accept={ACCEPT}
        multiple
        aria-label="Add image or video"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = ''; // picking the same file again still fires onChange
          if (files.length) void add(files);
        }}
      />
    </Root>
  );
}
