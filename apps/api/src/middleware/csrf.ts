import type { RequestHandler } from 'express';
import { UPLOAD_TYPES } from '@upview/shared';
import type { Config } from '../config';
import { csrfFailed } from '../errors';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/** SameSite=Lax cookie plus: every change must be JSON and come from our own origin. */
export const csrf =
  (config: Config): RequestHandler =>
  (req, _res, next) => {
    if (SAFE.has(req.method)) return next();
    // File uploads send the raw file with its own type; everything else must be JSON.
    const typeOk =
      req.path === '/uploads' ? req.is(Object.keys(UPLOAD_TYPES)) : req.is('application/json');
    if (!typeOk || req.get('origin') !== config.WEB_ORIGIN) return next(csrfFailed());
    next();
  };
