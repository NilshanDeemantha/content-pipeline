'use client';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import type { UserDto } from '@upview/shared';
import { apiFetch } from './api';

export const ME_KEY = ['me'] as const;

export const useMe = () =>
  useQuery({ queryKey: ME_KEY, queryFn: () => apiFetch<UserDto>('/auth/me'), staleTime: 60_000 });

/**
 * The signed-in user, or undefined while loading or redirecting. The API checks every request anyway;
 * this only decides which page to show: signed out → /login, temporary password → /change-password.
 */
export function useRequireUser(): UserDto | undefined {
  const router = useRouter();
  const path = usePathname();
  const { data, error } = useMe();
  const onChangePage = path === '/change-password';

  useEffect(() => {
    if (error && 'status' in error && error.status === 401) router.replace('/login');
    else if (data?.mustChangePassword && !onChangePage) router.replace('/change-password');
  }, [data, error, onChangePage, router]);

  // The change-password page is open to everyone (voluntary change); every other page needs a changed password.
  if (!data || (data.mustChangePassword && !onChangePage)) return undefined;
  return data;
}
