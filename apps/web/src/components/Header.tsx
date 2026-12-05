'use client';
import { useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { styled, useColorScheme, type Theme } from '@mui/material/styles';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown, KeyRound, LogOut, Moon, Plus, Sun, Users } from 'lucide-react';
import type { UserDto } from '@upview/shared';
import { apiFetch } from '@/lib/api';
import { useLive } from '@/lib/useLive';
import { Avatar } from './ui';

const Bar = styled('header')(({ theme }) => ({
  background: (theme.vars ?? theme).palette.background.paper,
  borderBottom: `1px solid ${(theme.vars ?? theme).palette.divider}`,
  padding: '12px 24px',
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '12px 16px',
}));
const btnStyle = ({ theme }: { theme: Theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  minHeight: 44,
  minWidth: 44,
  padding: '0 12px',
  borderRadius: 8,
  border: `1px solid ${(theme.vars ?? theme).palette.divider}`,
  background: (theme.vars ?? theme).palette.background.paper,
  color: (theme.vars ?? theme).palette.text.primary,
  font: 'inherit',
  fontWeight: 600,
  cursor: 'pointer',
  textDecoration: 'none',
});
const Btn = styled('button')(btnStyle);
const LinkBtn = styled(Link)(btnStyle);
const Primary = styled(Btn)({
  background: '#4F46E5',
  borderColor: '#4F46E5',
  color: '#fff',
  '&:hover': { background: '#4338CA' },
});
const UserBtn = styled(Btn)({ borderRadius: 999, padding: '0 10px 0 6px', gap: 10 });

export function Header({ user, onNewCampaign }: { user: UserDto; onNewCampaign?: () => void }) {
  const router = useRouter();
  const client = useQueryClient();
  const { mode, setMode } = useColorScheme();
  const dark = mode === 'dark';
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const live = useLive();

  async function signOut() {
    await apiFetch('/auth/logout', { method: 'POST', body: {} }).catch(() => undefined);
    client.clear();
    router.replace('/login');
  }

  return (
    <Bar>
      <div
        style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '1 1 240px', minWidth: 0 }}
      >
        <span
          aria-hidden="true"
          style={{
            width: 34,
            height: 34,
            borderRadius: 9,
            background: '#4F46E5',
            color: '#fff',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: 17,
          }}
        >
          U
        </span>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, lineHeight: 1.2 }}>
            Content Review Pipeline
          </div>
          <div style={{ fontSize: 12, opacity: 0.65 }}>Upview · Campaign assets</div>
        </div>
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
          justifyContent: 'flex-end',
        }}
      >
        <span
          role="status"
          title={live ? 'Updates arrive live' : 'Offline: reconnecting'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 12,
            opacity: 0.85,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: live ? '#10B981' : '#94A3B8',
            }}
          />
          {live ? 'Live' : 'Offline'}
        </span>
        <Btn
          type="button"
          aria-label="Dark mode"
          aria-pressed={dark}
          title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={() => setMode(dark ? 'light' : 'dark')}
        >
          {dark ? <Sun size={16} /> : <Moon size={16} />}
        </Btn>
        {user.role === 'lead' && (
          <LinkBtn href="/users">
            <Users size={16} /> Users
          </LinkBtn>
        )}
        {user.role === 'creator' && onNewCampaign && (
          <Primary type="button" onClick={onNewCampaign}>
            <Plus size={16} /> New campaign
          </Primary>
        )}
        <UserBtn
          type="button"
          aria-haspopup="menu"
          aria-expanded={!!anchor}
          onClick={(e: MouseEvent<HTMLElement>) => setAnchor(e.currentTarget)}
        >
          <Avatar name={user.name} size={28} />
          <span style={{ textAlign: 'left', lineHeight: 1.2 }}>
            <span style={{ display: 'block', fontSize: 13 }}>{user.name}</span>
            <span
              style={{ fontSize: 11, opacity: 0.65, textTransform: 'capitalize', fontWeight: 400 }}
            >
              {user.role === 'lead' ? 'Brand Lead' : user.role}
            </span>
          </span>
          <ChevronDown size={14} />
        </UserBtn>
        <Menu
          anchorEl={anchor}
          open={!!anchor}
          onClose={() => setAnchor(null)}
          slotProps={{ list: { 'aria-label': 'Account menu' } }}
        >
          <div
            style={{
              padding: '6px 16px 10px',
              borderBottom: '1px solid rgba(128,128,128,.25)',
              marginBottom: 4,
            }}
          >
            <div style={{ fontWeight: 600 }}>{user.name}</div>
            <div style={{ fontSize: 11, opacity: 0.65, fontFamily: 'monospace' }}>{user.email}</div>
          </div>
          <MenuItem component={Link} href="/change-password" style={{ minHeight: 44, gap: 8 }}>
            <KeyRound size={16} /> Change password
          </MenuItem>
          <MenuItem onClick={signOut} style={{ minHeight: 44, gap: 8 }}>
            <LogOut size={16} /> Sign out
          </MenuItem>
        </Menu>
      </div>
    </Bar>
  );
}
