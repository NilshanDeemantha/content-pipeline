import { createHash, randomBytes } from 'node:crypto';
import type { Request, Response } from 'express';
import type { Config } from '../config';
import type { Conn } from '../db/client';
import * as repo from '../repositories/sessions';
import type { UserRow } from '../repositories/users';

export const SESSION_COOKIE = 'sid';
const HOUR = 3_600_000;
export const SESSION_TTL = { short: 12 * HOUR, remember: 7 * 24 * HOUR };

export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export function createSession(db: Conn, userId: number, remember: boolean, now: Date) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(now.getTime() + (remember ? SESSION_TTL.remember : SESSION_TTL.short));
  repo.insertSession(db, { tokenHash: hashToken(token), userId, expiresAt, createdAt: now });
  return { token, expiresAt };
}

export function findSessionUser(db: Conn, token: string, now: Date): UserRow | undefined {
  return repo.findUserByTokenHash(db, hashToken(token), now);
}

export const deleteSessionsForUser = repo.deleteSessionsForUser;
export const deleteSession = (db: Conn, token: string) =>
  repo.deleteSessionByHash(db, hashToken(token));

export function readSessionToken(req: Request): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === SESSION_COOKIE)
      return decodeURIComponent(part.slice(i + 1).trim());
  }
  return undefined;
}

export function setSessionCookie(
  res: Response,
  config: Config,
  s: { token: string; expiresAt: Date },
  now: Date,
) {
  res.cookie(SESSION_COOKIE, s.token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.NODE_ENV === 'production',
    path: '/',
    maxAge: s.expiresAt.getTime() - now.getTime(),
  });
}

export function clearSessionCookie(res: Response, config: Config) {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.NODE_ENV === 'production',
    path: '/',
  });
}
