import { Router, type RequestHandler } from 'express';
import rateLimit, { ipKeyGenerator, type RateLimitInfo } from 'express-rate-limit';
import { changePasswordSchema, loginSchema } from '@upview/shared';
import {
  clearSessionCookie,
  deleteSession,
  readSessionToken,
  setSessionCookie,
} from '../auth/sessions';
import { findUserById } from '../repositories/users';
import { rateLimited, unauthenticated } from '../errors';
import { validate } from '../middleware/validate';
import { changePassword, login } from '../services/auth';
import { toUserDto } from '../services/users';
import type { Deps } from '../app';
import { requireAuth } from '../middleware/auth';

export function authRouter({ db, clock, config }: Deps) {
  const r = Router();
  const auth = requireAuth(db, clock);

  const tooMany: RequestHandler = (req, _res, next) => {
    const resetAt =
      (req as typeof req & { rateLimit?: RateLimitInfo }).rateLimit?.resetTime?.getTime() ??
      Date.now() + 60_000;
    next(rateLimited(Math.max(1, Math.ceil((resetAt - Date.now()) / 1000))));
  };

  // 5 failed attempts / 15 min per email + IP. No hard lockout (OWASP: lockouts lock out real users).
  const limiter = rateLimit({
    windowMs: 15 * 60_000,
    limit: 5,
    skipSuccessfulRequests: true,
    standardHeaders: false,
    legacyHeaders: false,
    keyGenerator: (req) => {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      return `${ipKeyGenerator(req.ip ?? '')}|${email}`;
    },
    handler: tooMany,
  });

  // Per IP across all emails: stops password spraying and hash-cost floods from one source.
  const ipLimiter = rateLimit({
    windowMs: 15 * 60_000,
    limit: 30,
    skipSuccessfulRequests: true,
    standardHeaders: false,
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip ?? ''),
    handler: tooMany,
  });
  // Per signed-in user: the current password cannot be brute-forced from a stolen session.
  const changeLimiter = rateLimit({
    windowMs: 15 * 60_000,
    limit: 5,
    skipSuccessfulRequests: true,
    standardHeaders: false,
    legacyHeaders: false,
    keyGenerator: (req) => `user:${req.user?.id ?? ''}`,
    handler: tooMany,
  });

  r.post('/login', ipLimiter, limiter, validate(loginSchema, 'body'), async (req, res) => {
    const { user, session } = await login(db, clock, req.valid as Parameters<typeof login>[2]);
    setSessionCookie(res, config, session, clock());
    res.json(toUserDto(user));
  });

  r.post('/logout', auth, (req, res) => {
    const token = readSessionToken(req);
    if (token) deleteSession(db, token);
    clearSessionCookie(res, config);
    res.status(204).end();
  });

  r.get('/me', auth, (req, res) => {
    const user = req.user && findUserById(db, req.user.id);
    if (!user) throw unauthenticated();
    res.json(toUserDto(user));
  });

  r.post(
    '/change-password',
    auth,
    changeLimiter,
    validate(changePasswordSchema, 'body'),
    async (req, res) => {
      const { user, session } = await changePassword(
        db,
        clock,
        req.user!.id,
        req.valid as Parameters<typeof changePassword>[3],
      );
      setSessionCookie(res, config, session, clock());
      res.json(toUserDto(user));
    },
  );

  return r;
}
