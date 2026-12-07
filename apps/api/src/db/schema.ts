import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { Role, Status, Verdict } from '@upview/shared';

const ts = (name: string) => integer(name, { mode: 'timestamp_ms' });

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: text('role').$type<Role>().notNull(),
  passwordHash: text('password_hash').notNull(),
  mustChangePassword: integer('must_change_password', { mode: 'boolean' }).notNull().default(true),
  createdBy: integer('created_by'),
  deactivatedAt: ts('deactivated_at'),
  createdAt: ts('created_at').notNull(),
});

export const sessions = sqliteTable(
  'sessions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    tokenHash: text('token_hash').notNull().unique(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id),
    expiresAt: ts('expires_at').notNull(),
    createdAt: ts('created_at').notNull(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
);

export const contentItems = sqliteTable(
  'content_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    assetUrls: text('asset_urls', { mode: 'json' }).$type<string[]>().notNull(),
    status: text('status').$type<Status>().notNull(),
    version: integer('version').notNull().default(1),
    /** Content version shown to people: 0 until first submitted, then +1 per submit of changed content. */
    revision: integer('revision').notNull().default(0),
    /** Content changed since the last submission, so the next submit starts a new revision. */
    edited: integer('edited', { mode: 'boolean' }).notNull().default(false),
    authorId: integer('author_id')
      .notNull()
      .references(() => users.id),
    reviewerId: integer('reviewer_id').references(() => users.id),
    createdAt: ts('created_at').notNull(),
    updatedAt: ts('updated_at').notNull(),
  },
  (t) => [
    index('items_status_updated_idx').on(t.status, t.updatedAt),
    index('items_author_idx').on(t.authorId),
    index('items_reviewer_idx').on(t.reviewerId),
  ],
);

export const reviews = sqliteTable(
  'reviews',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    itemId: integer('item_id')
      .notNull()
      .references(() => contentItems.id),
    reviewerId: integer('reviewer_id')
      .notNull()
      .references(() => users.id),
    verdict: text('verdict').$type<Verdict>().notNull(),
    comment: text('comment'),
    itemVersion: integer('item_version').notNull(),
    /** Content revision the review was made on; only reviews of the current revision count. */
    revision: integer('revision').notNull().default(0),
    createdAt: ts('created_at').notNull(),
  },
  (t) => [index('reviews_item_reviewer_idx').on(t.itemId, t.reviewerId, t.createdAt)],
);

export const auditEntries = sqliteTable(
  'audit_entries',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    itemId: integer('item_id')
      .notNull()
      .references(() => contentItems.id),
    actorId: integer('actor_id')
      .notNull()
      .references(() => users.id),
    type: text('type').$type<'transition' | 'edit' | 'review' | 'assign'>().notNull(),
    fromStatus: text('from_status').$type<Status>(),
    toStatus: text('to_status').$type<Status>(),
    comment: text('comment'),
    changes: text('changes', { mode: 'json' }).$type<
      Record<string, { from: string; to: string }>
    >(),
    version: integer('version').notNull(),
    createdAt: ts('created_at').notNull(),
  },
  (t) => [index('audit_item_idx').on(t.itemId, t.id)],
);
