import type { UserDto } from '@upview/shared';
import { generateTempPassword, hashPassword } from '../auth/password';
import { deleteSessionsForUser } from '../auth/sessions';
import type { Clock } from '../clock';
import type { Db } from '../db/client';
import { emailTaken, invalidTransition, notFound } from '../errors';
import {
  findUserById,
  insertUser,
  listActiveReviewers,
  listUsers,
  setDeactivated,
  setPassword,
  type UserRow,
} from '../repositories/users';

export function toUserDto(u: UserRow): UserDto {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    mustChangePassword: u.mustChangePassword,
    status: u.deactivatedAt
      ? 'deactivated'
      : u.mustChangePassword
        ? 'must_change_password'
        : 'active',
    createdAt: u.createdAt.toISOString(),
  };
}

export async function createUser(
  db: Db,
  clock: Clock,
  lead: { id: number },
  i: { name: string; email: string; role: 'creator' | 'reviewer' },
) {
  const temporaryPassword = generateTempPassword();
  try {
    const row = insertUser(db, {
      ...i,
      passwordHash: await hashPassword(temporaryPassword),
      mustChangePassword: true,
      createdBy: lead.id,
      createdAt: clock(),
    });
    return { user: toUserDto(row), temporaryPassword };
  } catch (e) {
    if (e instanceof Error && 'code' in e && e.code === 'SQLITE_CONSTRAINT_UNIQUE')
      throw emailTaken();
    throw e;
  }
}

export async function resetPassword(db: Db, lead: { id: number }, id: number) {
  const target = findUserById(db, id);
  if (!target) throw notFound();
  if (target.deactivatedAt || target.id === lead.id)
    throw invalidTransition('That account cannot be reset.');
  const temporaryPassword = generateTempPassword();
  const hash = await hashPassword(temporaryPassword);
  db.transaction((tx) => {
    setPassword(tx, id, hash, true);
    deleteSessionsForUser(tx, id);
  });
  return {
    user: toUserDto({ ...target, passwordHash: hash, mustChangePassword: true }),
    temporaryPassword,
  };
}

export function deactivateUser(db: Db, clock: Clock, lead: { id: number }, id: number) {
  const target = findUserById(db, id);
  if (!target) throw notFound();
  if (target.id === lead.id) throw invalidTransition('You cannot deactivate yourself.');
  const at = clock();
  db.transaction((tx) => {
    setDeactivated(tx, id, at);
    deleteSessionsForUser(tx, id);
  });
  return toUserDto({ ...target, deactivatedAt: target.deactivatedAt ?? at });
}

export const listAllUsers = (db: Db) => listUsers(db).map(toUserDto);

export const reviewerChoices = (db: Db) =>
  listActiveReviewers(db).map((u) => ({ id: u.id, name: u.name, role: u.role }));
