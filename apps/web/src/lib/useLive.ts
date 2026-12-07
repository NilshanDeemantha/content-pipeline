'use client';
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

/** One EventSource for the signed-in page. EventSource reconnects by itself; on every (re)connect we refetch to catch up. */
export function useLive(): boolean {
  const qc = useQueryClient();
  const [live, setLive] = useState(false);
  useEffect(() => {
    // A refetch while a change is in flight would overwrite its optimistic state; every mutation
    // refetches the lists when it settles, so skipping these loses nothing.
    const refreshLists = () => {
      if (qc.isMutating() === 0) void qc.invalidateQueries({ queryKey: ['items'] });
    };
    const es = new EventSource('/api/v1/events');
    es.onopen = () => {
      setLive(true);
      refreshLists();
    };
    es.onerror = () => setLive(false);
    es.addEventListener('item.changed', (e) => {
      const { id } = JSON.parse((e as MessageEvent<string>).data) as { id: number };
      refreshLists();
      void qc.invalidateQueries({ queryKey: ['item', id] });
    });
    return () => es.close();
  }, [qc]);
  return live;
}
