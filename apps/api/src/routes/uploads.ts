import express, { Router } from 'express';
import { MAX_VIDEO_BYTES, UPLOAD_TYPES } from '@upview/shared';
import { notFound } from '../errors';
import { saveUpload } from '../services/uploads';

/** Public: anyone with the (random, unguessable) link can view a file. GET only; POST falls through. */
export function uploadFilesRouter(dir: string): Router {
  const r = Router();
  const files = express.static(dir, {
    index: false,
    dotfiles: 'deny',
    immutable: true,
    maxAge: '1y',
  });
  r.get('/:name', files, (_req, _res, next) => next(notFound()));
  return r;
}

/** POST the raw file as the body with its own Content-Type (e.g. image/png). Signed-in users only. */
export function uploadsRouter(dir: string): Router {
  const r = Router();
  r.post(
    '/',
    express.raw({ type: Object.keys(UPLOAD_TYPES), limit: MAX_VIDEO_BYTES }),
    async (req, res) => {
      res.status(201).json({ url: await saveUpload(dir, req.body) });
    },
  );
  return r;
}
