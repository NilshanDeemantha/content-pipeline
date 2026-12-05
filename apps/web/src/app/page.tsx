'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useRequireUser } from '@/lib/useRequireUser';

export default function Home() {
  const router = useRouter();
  const user = useRequireUser();
  useEffect(() => {
    if (user) router.replace('/board');
  }, [user, router]);
  return null;
}
