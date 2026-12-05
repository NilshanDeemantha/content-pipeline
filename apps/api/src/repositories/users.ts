import { eq } from 'drizzle-orm';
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
