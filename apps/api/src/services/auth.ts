import { randomBytes } from 'node:crypto';
import { createSession, deleteSessionsForUser } from '../auth/sessions';
import { hashPassword, verifyPassword } from '../auth/password';
import type { Clock } from '../clock';
import type { Db } from '../db/client';
import { invalidCredentials, unauthenticated } from '../errors';
import { findUserByEmail, findUserById, setPassword, type UserRow } from '../repositories/users';
import { toUserDto } from './users';

// Verified against when the email is unknown, so timing does not reveal which emails exist.
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= hashPassword(randomBytes(16).toString('hex')));

export async function login(
  db: Db,
  clock: Clock,
  i: { email: string; password: string; remember: boolean },
): Promise<{ user: UserRow; session: ReturnType<typeof createSession> }> {
  const user = findUserByEmail(db, i.email);
  const ok = await verifyPassword(user?.passwordHash ?? (await getDummyHash()), i.password);
  if (!user || !ok || user.deactivatedAt) throw invalidCredentials();
  return { user, session: createSession(db, user.id, i.remember, clock()) };
}

export async function changePassword(
  db: Db,
  clock: Clock,
  userId: number,
  i: { currentPassword: string; newPassword: string },
): Promise<{ user: UserRow; session: ReturnType<typeof createSession> }> {
  const current = findUserById(db, userId);
  if (!current || !(await verifyPassword(current.passwordHash, i.currentPassword)))
    throw invalidCredentials();
  const hash = await hashPassword(i.newPassword);
  return db.transaction((tx) => {
    setPassword(tx, userId, hash, false);
    deleteSessionsForUser(tx, userId); // rotate: every old session dies, a fresh one is issued
    const session = createSession(tx, userId, false, clock());
    return { user: { ...current, passwordHash: hash, mustChangePassword: false }, session };
  });
}

/** The signed-in user, fresh from the database (role or name may have changed since sign-in). */
export function currentUser(db: Db, id: number) {
  const user = findUserById(db, id);
  if (!user) throw unauthenticated();
  return toUserDto(user);
}
