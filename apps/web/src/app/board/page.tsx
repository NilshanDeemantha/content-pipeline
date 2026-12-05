'use client';
import { useRequireUser } from '@/lib/useRequireUser';

// Placeholder until Task 13 builds the board.
export default function BoardPage() {
  const user = useRequireUser();
  if (!user) return null;
  return (
    <main style={{ padding: 24 }}>
      Signed in as {user.name} ({user.role}). The board arrives in Task 13.
    </main>
  );
}
