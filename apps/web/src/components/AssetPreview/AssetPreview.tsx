'use client';
import { useState } from 'react';
import { assetKind } from '@upview/shared';
import { Img, ThumbImg, ThumbVideo, Video } from './styles';

/**
 * Shows an image or video asset; anything else (a Figma link, a broken URL) shows nothing.
 * `thumb` is the small, control-free version for board cards.
 */
export function AssetPreview({ url, thumb = false }: { url: string; thumb?: boolean }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const kind = assetKind(url);
  if (!kind || failedUrl === url) return null;
  const fail = () => setFailedUrl(url);
  if (kind === 'image') {
    const I = thumb ? ThumbImg : Img;
    return <I src={url} alt="" loading="lazy" onError={fail} />;
  }
  return thumb ? (
    <ThumbVideo src={url} muted preload="metadata" aria-hidden="true" onError={fail} />
  ) : (
    <Video src={url} controls preload="metadata" onError={fail} />
  );
}
