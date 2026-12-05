import type { RequestHandler } from 'express';
import { findSessionUser, readSessionToken } from '../auth/sessions';
import type { Clock } from '../clock';
import type { Db } from '../db/client';
import { forbidden, passwordChangeRequired, unauthenticated } from '../errors';

const ALLOWED_WHILE_CHANGING = new Set([
  '/api/v1/auth/me',
  '/api/v1/auth/change-password',
  '/api/v1/auth/logout',
]);

export function requireAuth(db: Db, clock: Clock): RequestHandler {
  return (req, _res, next) => {
    const token = readSessionToken(req);
    const user = token ? findSessionUser(db, token, clock()) : undefined;
    if (!user) return next(unauthenticated());
    req.user = {
      id: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
      mustChangePassword: user.mustChangePassword,
    };
    if (user.mustChangePassword && !ALLOWED_WHILE_CHANGING.has(req.baseUrl + req.path)) {
      return next(passwordChangeRequired());
    }
    next();
  };
}

export const requireLead: RequestHandler = (req, _res, next) =>
  req.user?.role === 'lead' ? next() : next(forbidden('NOT_LEAD'));
