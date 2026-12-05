import { and, eq, inArray, isNull } from 'drizzle-orm';
import type { Conn } from '../db/client';
import { users } from '../db/schema';

export type UserRow = typeof users.$inferSelect;

export const findUserByEmail = (db: Conn, email: string): UserRow | undefined =>
  db.select().from(users).where(eq(users.email, email)).get();

export const findUserById = (db: Conn, id: number): UserRow | undefined =>
  db.select().from(users).where(eq(users.id, id)).get();

export const setPassword = (
  db: Conn,
  id: number,
  passwordHash: string,
  mustChangePassword: boolean,
) => db.update(users).set({ passwordHash, mustChangePassword }).where(eq(users.id, id)).run();

export const insertUser = (db: Conn, v: typeof users.$inferInsert): UserRow =>
  db.insert(users).values(v).returning().get();

export const listUsers = (db: Conn): UserRow[] => db.select().from(users).orderBy(users.id).all();

export const setDeactivated = (db: Conn, id: number, at: Date) =>
  db.update(users).set({ deactivatedAt: at }).where(eq(users.id, id)).run();

export const listActiveReviewers = (db: Conn): UserRow[] =>
  db
    .select()
    .from(users)
    .where(and(isNull(users.deactivatedAt), inArray(users.role, ['reviewer', 'lead'])))
    .orderBy(users.name)
    .all();

export const findUsersByIds = (db: Conn, ids: number[]): UserRow[] =>
  ids.length ? db.select().from(users).where(inArray(users.id, ids)).all() : [];
