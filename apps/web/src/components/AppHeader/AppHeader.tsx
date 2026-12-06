'use client';
import { useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Menu from '@mui/material/Menu';
import { useColorScheme } from '@mui/material/styles';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown, KeyRound, LogOut, Moon, Plus, Sun, Users } from 'lucide-react';
import type { UserDto } from '@upview/shared';
import { Avatar } from '@/components/Avatar';
import { Button, ButtonLink } from '@/components/Button';
import { apiFetch } from '@/lib/api';
import { useLive } from '@/lib/useLive';
import {
  Actions,
  Bar,
  Brand,
  BrandName,
  BrandSub,
  LiveDot,
  LiveStatus,
  Logo,
  MenuEmail,
  MenuHead,
  MenuName,
  MenuRow,
  UserBtn,
  UserName,
  UserRole,
  UserText,
} from './styles';

export function AppHeader({ user, onNewCampaign }: { user: UserDto; onNewCampaign?: () => void }) {
  const router = useRouter();
  const client = useQueryClient();
  const { mode, systemMode, setMode } = useColorScheme();
  // 'system' follows the OS, so judge by what is actually showing.
  const dark = (mode === 'system' ? systemMode : mode) === 'dark';
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const live = useLive();

  async function signOut() {
    await apiFetch('/auth/logout', { method: 'POST', body: {} }).catch(() => undefined);
    client.clear();
    router.replace('/login');
  }

  return (
    <Bar>
      <Brand>
        <Logo aria-hidden="true">U</Logo>
        <div>
          <BrandName>Content Review Pipeline</BrandName>
          <BrandSub>Upview · Campaign assets</BrandSub>
        </div>
      </Brand>
      <Actions>
        <LiveStatus
          role="status"
          live={live}
          title={live ? 'Updates arrive live' : 'Offline: reconnecting'}
        >
          <LiveDot aria-hidden="true" live={live} />
          {live ? 'Live' : 'Offline'}
        </LiveStatus>
        <Button
          iconOnly
          aria-label="Dark mode"
          aria-pressed={dark}
          title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={() => setMode(dark ? 'light' : 'dark')}
        >
          {dark ? <Sun size={16} /> : <Moon size={16} />}
        </Button>
        {user.role === 'lead' && (
          <ButtonLink href="/users">
            <Users size={16} /> Users
          </ButtonLink>
        )}
        {user.role === 'creator' && onNewCampaign && (
          <Button variant="primary" onClick={onNewCampaign}>
            <Plus size={16} /> New campaign
          </Button>
        )}
        <UserBtn
          aria-haspopup="menu"
          aria-expanded={!!anchor}
          onClick={(e: MouseEvent<HTMLElement>) => setAnchor(e.currentTarget)}
        >
          <Avatar name={user.name} size={28} />
          <UserText>
            <UserName>{user.name}</UserName>
            <UserRole>{user.role === 'lead' ? 'Brand Lead' : user.role}</UserRole>
          </UserText>
          <ChevronDown size={14} />
        </UserBtn>
        <Menu
          anchorEl={anchor}
          open={!!anchor}
          onClose={() => setAnchor(null)}
          slotProps={{ list: { 'aria-label': 'Account menu' } }}
        >
          <MenuHead>
            <MenuName>{user.name}</MenuName>
            <MenuEmail>{user.email}</MenuEmail>
          </MenuHead>
          <MenuRow component={Link} href="/change-password">
            <KeyRound size={16} /> Change password
          </MenuRow>
          <MenuRow onClick={signOut}>
            <LogOut size={16} /> Sign out
          </MenuRow>
        </Menu>
      </Actions>
    </Bar>
  );
}
