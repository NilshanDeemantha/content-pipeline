'use client';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { ActiveList, ItemDto, Page } from '@upview/shared';
import { apiFetch } from './api';

export const PUBLISHED_PAGE_SIZE = 12;
export const SEARCH_PAGE_SIZE = 50;

/** Every visible active item, in full: a hidden card could be missed work. */
export const useActiveItems = () =>
  useQuery({
    queryKey: ['items', 'active'],
    queryFn: () => apiFetch<ActiveList>('/items?scope=active'),
  });

/** Published is the only list that grows forever, so it is the only one that is paged. */
export const usePublishedPages = () =>
  useInfiniteQuery({
    queryKey: ['items', 'published'],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      apiFetch<Page<ItemDto>>(
        `/items?status=published&page=${pageParam}&pageSize=${PUBLISHED_PAGE_SIZE}`,
      ),
    getNextPageParam: (last) =>
      last.page.page < last.page.totalPages ? last.page.page + 1 : undefined,
  });

/** Server search over older Published items. Its own cache per search text, so a stale answer cannot overwrite a newer one. */
export const usePublishedSearch = (nq: string) =>
  useQuery({
    queryKey: ['items', 'published', { q: nq }],
    enabled: nq.length > 0,
    queryFn: ({ signal }) =>
      apiFetch<Page<ItemDto>>(
        `/items?status=published&page=1&pageSize=${SEARCH_PAGE_SIZE}&q=${encodeURIComponent(nq)}`,
        { signal },
      ),
  });
