import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  UPLOAD_TYPES,
  UPLOADS_PATH,
  type UploadMime,
} from '@upview/shared';
import { badRequest } from '../errors';

const ascii = (b: Buffer, at: number, s: string) =>
  b.subarray(at, at + s.length).toString('latin1') === s;

/** The file's real type from its first bytes, never from the name or the Content-Type header. */
export function sniffType(b: Buffer): UploadMime | null {
  if (b.length < 12) return null;
  if (b[0] === 0x89 && ascii(b, 1, 'PNG')) return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (ascii(b, 0, 'GIF8')) return 'image/gif';
  if (ascii(b, 0, 'RIFF') && ascii(b, 8, 'WEBP')) return 'image/webp';
  if (ascii(b, 4, 'ftyp')) return 'video/mp4';
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return 'video/webm';
  return null;
}

/** Checks and stores one uploaded file; returns the path to save in assetUrl. */
export async function saveUpload(dir: string, body: unknown): Promise<string> {
  if (!Buffer.isBuffer(body) || body.length === 0)
    throw badRequest(
      [{ path: 'file', message: 'Send the file as the request body' }],
      'No file received.',
    );
  const type = sniffType(body);
  if (!type)
    throw badRequest(
      [{ path: 'file', message: 'Allowed: PNG, JPG, GIF, WebP, MP4, WebM' }],
      'This file type is not allowed.',
    );
  const max = type.startsWith('image/') ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
  if (body.length > max)
    throw badRequest(
      [{ path: 'file', message: `Max ${max / 1024 / 1024} MB for this file type` }],
      'The file is too large.',
    );
  const name = `${randomUUID()}.${UPLOAD_TYPES[type]}`;
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, name), body, { flag: 'wx' });
  return `${UPLOADS_PATH}${name}`;
}
