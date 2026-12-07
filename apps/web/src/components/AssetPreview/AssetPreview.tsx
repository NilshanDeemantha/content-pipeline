'use client';
import { useState } from 'react';
import { File } from 'lucide-react';
import { assetKind } from '@upview/shared';
import { FileTile, ImageLink, Img, ThumbImg, ThumbVideo, Video } from './styles';

function fileName(url: string): string {
  const last = url.split(/[?#]/)[0]!.split('/').pop() || url;
  try {
    return decodeURIComponent(last);
  } catch {
    return last; // a stray % (e.g. "50%-off.pdf") is not valid escaping: show it as is
  }
}

/**
 * Shows an image or a video player. A file that cannot be previewed shows its name instead;
 * `thumb` (board cards) shows nothing for those, to keep the card clean.
 */
export function AssetPreview({ url, thumb = false }: { url: string; thumb?: boolean }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const kind = failedUrl === url ? null : assetKind(url);
  const fail = () => setFailedUrl(url);

  if (thumb) {
    if (kind === 'image') return <ThumbImg src={url} alt="" loading="lazy" onError={fail} />;
    if (kind === 'video')
      // #t=2 makes the browser show a frame from 2 s in, not a possibly blank first frame.
      return (
        <ThumbVideo src={`${url}#t=2`} muted preload="metadata" aria-hidden="true" onError={fail} />
      );
    return null;
  }
  if (kind === 'image')
    return (
      <ImageLink
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open image full size"
      >
        <Img src={url} alt="" loading="lazy" onError={fail} />
      </ImageLink>
    );
  if (kind === 'video') return <Video src={url} controls preload="metadata" onError={fail} />;
  return (
    <FileTile href={url} target="_blank" rel="noopener noreferrer">
      <File size={20} aria-hidden="true" />
      {fileName(url)}
    </FileTile>
  );
}
