import type { UserDto } from '@upview/shared';
import type { UserRow } from '../repositories/users';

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
