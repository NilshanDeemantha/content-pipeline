import { and, eq, gt, isNull } from 'drizzle-orm';
import type { Conn } from '../db/client';
import { sessions, users } from '../db/schema';
import type { UserRow } from './users';

export const insertSession = (db: Conn, v: typeof sessions.$inferInsert) =>
  db.insert(sessions).values(v).run();

/** The user behind a live session; deactivated users never match. */
export const findUserByTokenHash = (db: Conn, tokenHash: string, now: Date): UserRow | undefined =>
  db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(
        eq(sessions.tokenHash, tokenHash),
        gt(sessions.expiresAt, now),
        isNull(users.deactivatedAt),
      ),
    )
    .get()?.user;

export const deleteSessionsForUser = (db: Conn, userId: number) =>
  db.delete(sessions).where(eq(sessions.userId, userId)).run();

export const deleteSessionByHash = (db: Conn, tokenHash: string) =>
  db.delete(sessions).where(eq(sessions.tokenHash, tokenHash)).run();
