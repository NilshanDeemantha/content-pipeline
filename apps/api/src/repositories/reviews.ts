import { and, eq, getTableColumns, inArray } from 'drizzle-orm';
import type { Conn } from '../db/client';
import { contentItems, reviews } from '../db/schema';

export type ReviewRecord = typeof reviews.$inferSelect;

/** Reviews of each item's CURRENT content revision: approvals of older content no longer count. */
export const reviewsForItems = (db: Conn, itemIds: number[]): ReviewRecord[] =>
  itemIds.length
    ? db
        .select(getTableColumns(reviews))
        .from(reviews)
        .innerJoin(
          contentItems,
          and(eq(contentItems.id, reviews.itemId), eq(contentItems.revision, reviews.revision)),
        )
        .where(inArray(reviews.itemId, itemIds))
        .orderBy(reviews.id)
        .all()
    : [];

export const insertReview = (db: Conn, v: typeof reviews.$inferInsert) =>
  db.insert(reviews).values(v).run();
