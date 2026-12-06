'use client';
import { Button } from '@/components/Button';
import type { UserDto } from '@upview/shared';
import { relativeTime } from '@/lib/format';
import { Avatar } from '@/components/Avatar';
import { ActionsCell, Person, RoleCell, Row, Table, Wrap, You } from './styles';

const STATUS: Record<UserDto['status'], string> = {
  active: 'Active',
  must_change_password: 'Must change password',
  deactivated: 'Deactivated',
};

export function UsersTable({
  users,
  meId,
  onReset,
  onDeactivate,
}: {
  users: UserDto[];
  meId: number;
  onReset: (u: UserDto) => void;
  onDeactivate: (u: UserDto) => void;
}) {
  return (
    <Wrap>
      <Table>
        <thead>
          <tr>
            {['Name', 'Email', 'Role', 'Status', 'Added', ''].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <Row key={u.id} inactive={u.status === 'deactivated'}>
              <td>
                <Person>
                  <Avatar name={u.name} /> {u.name}
                  {u.id === meId && <You>(you)</You>}
                </Person>
              </td>
              <td>{u.email}</td>
              <RoleCell>{u.role}</RoleCell>
              <td>{STATUS[u.status]}</td>
              <td>{relativeTime(u.createdAt)}</td>
              <ActionsCell>
                {u.status !== 'deactivated' && u.id !== meId && (
                  <>
                    <Button size="sm" onClick={() => onReset(u)}>
                      Reset password
                    </Button>
                    <Button size="sm" variant="dangerOutline" onClick={() => onDeactivate(u)}>
                      Deactivate
                    </Button>
                  </>
                )}
              </ActionsCell>
            </Row>
          ))}
        </tbody>
      </Table>
    </Wrap>
  );
}
