import type { RequestHandler } from 'express';
import type { Config } from '../config';
import { csrfFailed } from '../errors';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/** SameSite=Lax cookie plus: every change must be JSON and come from our own origin. */
export const csrf =
  (config: Config): RequestHandler =>
  (req, _res, next) => {
    if (SAFE.has(req.method)) return next();
    if (!req.is('application/json') || req.get('origin') !== config.WEB_ORIGIN)
      return next(csrfFailed());
    next();
  };
