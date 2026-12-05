'use client';
import Button from '@mui/material/Button';
import type { UserDto } from '@upview/shared';
import { relativeTime } from '@/lib/format';
import { Avatar } from './ui';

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
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
        <thead>
          <tr style={{ textAlign: 'left' }}>
            {['Name', 'Email', 'Role', 'Status', 'Added', ''].map((h) => (
              <th key={h} style={{ padding: '8px 12px' }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr
              key={u.id}
              style={{
                borderTop: '1px solid rgba(128,128,128,.3)',
                opacity: u.status === 'deactivated' ? 0.55 : 1,
              }}
            >
              <td style={{ padding: '10px 12px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Avatar name={u.name} /> {u.name}
                  {u.id === meId && <small>(you)</small>}
                </span>
              </td>
              <td style={{ padding: '10px 12px' }}>{u.email}</td>
              <td style={{ padding: '10px 12px', textTransform: 'capitalize' }}>{u.role}</td>
              <td style={{ padding: '10px 12px' }}>{STATUS[u.status]}</td>
              <td style={{ padding: '10px 12px' }}>{relativeTime(u.createdAt)}</td>
              <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                {u.status !== 'deactivated' && u.id !== meId && (
                  <>
                    <Button size="small" onClick={() => onReset(u)}>
                      Reset password
                    </Button>
                    <Button size="small" color="error" onClick={() => onDeactivate(u)}>
                      Deactivate
                    </Button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
