import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';

const SAFE = /^[\w.-]{1,64}$/;

export const requestId: RequestHandler = (req, res, next) => {
  const incoming = req.header('x-request-id');
  req.id = incoming && SAFE.test(incoming) ? incoming : randomUUID();
  res.setHeader('X-Request-Id', req.id);
  next();
};
