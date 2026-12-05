import { inArray } from 'drizzle-orm';
import type { Conn } from '../db/client';
import { reviews } from '../db/schema';

export type ReviewRecord = typeof reviews.$inferSelect;

export const reviewsForItems = (db: Conn, itemIds: number[]): ReviewRecord[] =>
  itemIds.length
    ? db.select().from(reviews).where(inArray(reviews.itemId, itemIds)).orderBy(reviews.id).all()
    : [];

export const insertReview = (db: Conn, v: typeof reviews.$inferInsert) =>
  db.insert(reviews).values(v).run();
