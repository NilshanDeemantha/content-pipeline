import { and, desc, eq, inArray, ne, or, sql } from 'drizzle-orm';
import { ACTIVE_STATUSES, type Status } from '@upview/shared';
import type { Conn } from '../db/client';
import { contentItems } from '../db/schema';

export type ItemRow = typeof contentItems.$inferSelect;

const newestFirst = [desc(contentItems.updatedAt), desc(contentItems.id)] as const;

/** Visibility lives in SQL: no draft of someone else, nothing deleted. */
export const listActiveItems = (db: Conn, meId: number, limit: number): ItemRow[] =>
  db
    .select()
    .from(contentItems)
    .where(
      and(
        inArray(contentItems.status, [...ACTIVE_STATUSES]),
        or(ne(contentItems.status, 'draft'), eq(contentItems.authorId, meId)),
      ),
    )
    .orderBy(...newestFirst)
    .limit(limit)
    .all();

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** One page of one status (and author). `nq` is already normalized (see normalizeQuery). */
export function listItemsPage(
  db: Conn,
  o: {
    meId: number;
    status: Exclude<Status, 'deleted'>;
    authorId?: number;
    nq?: string;
    page: number;
    pageSize: number;
  },
) {
  const search = o.nq
    ? or(
        sql`lower(${contentItems.title}) like ${'%' + escapeLike(o.nq) + '%'} escape '\\'`,
        sql`('cmp-' || ${contentItems.id}) like ${'%' + escapeLike(o.nq) + '%'} escape '\\'`,
      )
    : undefined;
  const where = and(
    eq(contentItems.status, o.status),
    // Same visibility as the board: only your own drafts.
    o.status === 'draft' ? eq(contentItems.authorId, o.meId) : undefined,
    o.authorId ? eq(contentItems.authorId, o.authorId) : undefined,
    search,
  );
  const total =
    db
      .select({ n: sql<number>`count(*)` })
      .from(contentItems)
      .where(where)
      .get()?.n ?? 0;
  const rows = db
    .select()
    .from(contentItems)
    .where(where)
    .orderBy(...newestFirst)
    .limit(o.pageSize)
    .offset((o.page - 1) * o.pageSize)
    .all();
  return { rows, total };
}

export const findItem = (db: Conn, id: number): ItemRow | undefined =>
  db.select().from(contentItems).where(eq(contentItems.id, id)).get();

export const insertItem = (db: Conn, v: typeof contentItems.$inferInsert): ItemRow =>
  db.insert(contentItems).values(v).returning().get();

/** Compare-and-set on the version: false means someone else changed the item first. */
export function updateItemIfVersion(
  db: Conn,
  id: number,
  expectedVersion: number,
  patch: Partial<
    Pick<
      ItemRow,
      | 'title'
      | 'description'
      | 'assetUrls'
      | 'status'
      | 'reviewerId'
      | 'revision'
      | 'edited'
      | 'updatedAt'
    >
  >,
): boolean {
  const r = db
    .update(contentItems)
    .set({ ...patch, version: sql`${contentItems.version} + 1` })
    .where(and(eq(contentItems.id, id), eq(contentItems.version, expectedVersion)))
    .run();
  return r.changes === 1;
}
