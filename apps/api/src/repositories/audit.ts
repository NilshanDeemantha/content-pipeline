import { eq } from 'drizzle-orm';
import type { Conn } from '../db/client';
import { auditEntries } from '../db/schema';

export type AuditRecord = typeof auditEntries.$inferSelect;

/** Oldest first. */
export const auditForItem = (db: Conn, itemId: number): AuditRecord[] =>
  db
    .select()
    .from(auditEntries)
    .where(eq(auditEntries.itemId, itemId))
    .orderBy(auditEntries.createdAt, auditEntries.id)
    .all();

export const insertAudit = (db: Conn, v: typeof auditEntries.$inferInsert) =>
  db.insert(auditEntries).values(v).run();
