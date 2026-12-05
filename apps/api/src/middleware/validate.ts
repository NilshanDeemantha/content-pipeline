import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { badRequest } from '../errors';

/** Parses req.body / req.query with Zod; the typed result is on req.valid. */
export function validate(schema: z.ZodType, source: 'body' | 'query'): RequestHandler {
  return (req, _res, next) => {
    const r = schema.safeParse(req[source]);
    if (!r.success) {
      return next(
        badRequest(r.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }))),
      );
    }
    req.valid = r.data;
    next();
  };
}
