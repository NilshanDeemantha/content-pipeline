'use client';
import { useCallback, useState } from 'react';

/** Which board columns are collapsed, remembered per user in localStorage. */
export function useCollapsed(userId: number) {
  const key = `board.collapsed.${userId}`;
  const [state, setState] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, boolean>;
    } catch {
      return {};
    }
  });
  const toggle = useCallback(
    (col: string) =>
      setState((prev) => {
        const next = { ...prev, [col]: !prev[col] };
        localStorage.setItem(key, JSON.stringify(next));
        return next;
      }),
    [key],
  );
  return [state, toggle] as const;
}
