/** Uploaded campaign files are served from here; the item's assetUrl stores this path. */
export const UPLOADS_PATH = '/api/v1/uploads/';

export const UPLOAD_TYPES = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
} as const;
export type UploadMime = keyof typeof UPLOAD_TYPES;

/** A campaign has 1 to 3 asset files. */
export const MAX_ASSETS = 3;

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

/** An uploaded file's path: random UUID name plus one of the allowed extensions. */
export const UPLOADED_ASSET = /^\/api\/v1\/uploads\/[0-9a-f-]{36}\.(png|jpg|gif|webp|mp4|webm)$/;

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif|svg)$/i;
const VIDEO_EXT = /\.(mp4|webm|mov|m4v)$/i;

/** How to preview an asset URL, judged by its file extension. */
export function assetKind(url: string): 'image' | 'video' | null {
  const path = url.split(/[?#]/)[0] ?? '';
  if (IMAGE_EXT.test(path)) return 'image';
  if (VIDEO_EXT.test(path)) return 'video';
  return null;
}
