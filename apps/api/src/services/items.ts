import type {
  ActionBody,
  ActiveList,
  AuditDto,
  CreateItemInput,
  EditItemInput,
  ItemDetailDto,
  ItemDto,
  Page,
  Status,
} from '@upview/shared';
import { normalizeQuery } from '@upview/shared';
import type { Clock } from '../clock';
import { decide, DomainError } from '../domain/decide';
import { EDITABLE_FROM } from '../domain/moves';
import { auditRevisions, revisionAfter, shownRevision } from '../domain/revision';
import {
  AppError,
  forbidden,
  notFound,
  invalidReviewer,
  invalidTransition,
  versionConflict,
} from '../errors';
import { insertAudit } from '../repositories/audit';
import { insertItem, updateItemIfVersion } from '../repositories/items';
import { insertReview } from '../repositories/reviews';
import { findUserById, findUsersByIds } from '../repositories/users';
import { allowedActions } from '../domain/allowed';
import type { Actor, ItemState } from '../domain/moves';
import { computeReviewStatus, latestVerdicts, type ReviewRow } from '../domain/reviews';
import type { Conn, Db } from '../db/client';
import { auditForItem } from '../repositories/audit';
import { findItem, listActiveItems, listItemsPage, type ItemRow } from '../repositories/items';
import { reviewsForItems, type ReviewRecord } from '../repositories/reviews';

export const ACTIVE_CAP = 500;
export type CurrentUser = NonNullable<Express.Request['user']>;

const toActor = (u: CurrentUser): Actor => ({ id: u.id, role: u.role, active: true });
const toState = (r: ItemRow): ItemState => ({
  id: r.id,
  status: r.status,
  authorId: r.authorId,
  reviewerId: r.reviewerId,
  version: r.version,
});
const toReviewRows = (rs: ReviewRecord[]): ReviewRow[] =>
  rs.map((r) => ({ reviewerId: r.reviewerId, verdict: r.verdict, createdAt: r.createdAt }));

type Names = Map<number, string>;
const nameOf = (names: Names, id: number) => ({ id, name: names.get(id) ?? 'Unknown' });

function loadNames(db: Conn, ids: Iterable<number>): Names {
  return new Map(findUsersByIds(db, [...new Set(ids)]).map((u) => [u.id, u.name]));
}

export function toItemDto(
  row: ItemRow,
  actor: CurrentUser,
  reviews: ReviewRecord[],
  names: Names,
): ItemDto {
  const rows = toReviewRows(reviews);
  const latest = [...latestVerdicts(rows).values()];
  return {
    id: row.id,
    code: `CMP-${row.id}`,
    title: row.title,
    description: row.description,
    assetUrls: row.assetUrls,
    assetUrl: row.assetUrls[0] ?? '',
    status: row.status,
    version: row.version,
    revision: shownRevision(row.revision),
    author: nameOf(names, row.authorId),
    reviewer: row.reviewerId === null ? null : nameOf(names, row.reviewerId),
    approvals: latest.filter((v) => v === 'approve').length,
    changeRequests: latest.filter((v) => v === 'request_changes').length,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    allowedActions: allowedActions(toState(row), toActor(actor), rows),
  };
}

function toDtos(db: Conn, user: CurrentUser, rows: ItemRow[]): ItemDto[] {
  const byItem = Map.groupBy(
    reviewsForItems(
      db,
      rows.map((r) => r.id),
    ),
    (r) => r.itemId,
  );
  const names = loadNames(
    db,
    rows.flatMap((r) => (r.reviewerId === null ? [r.authorId] : [r.authorId, r.reviewerId])),
  );
  return rows.map((r) => toItemDto(r, user, byItem.get(r.id) ?? [], names));
}

export function listActive(db: Db, user: CurrentUser): ActiveList {
  const rows = listActiveItems(db, user.id, ACTIVE_CAP + 1);
  return { data: toDtos(db, user, rows.slice(0, ACTIVE_CAP)), truncated: rows.length > ACTIVE_CAP };
}

export function listPage(
  db: Db,
  user: CurrentUser,
  q: {
    status: Exclude<Status, 'deleted'>;
    authorId?: number;
    page: number;
    pageSize: number;
    q?: string;
  },
): Page<ItemDto> {
  const nq = q.q ? normalizeQuery(q.q) : undefined;
  const { rows, total } = listItemsPage(db, {
    meId: user.id,
    status: q.status,
    authorId: q.authorId,
    nq: nq || undefined,
    page: q.page,
    pageSize: q.pageSize,
  });
  return {
    data: toDtos(db, user, rows),
    page: {
      page: q.page,
      pageSize: q.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / q.pageSize)),
    },
  };
}

export function getDetail(db: Db, user: CurrentUser, id: number): ItemDetailDto {
  const row = findItem(db, id);
  // 404 (not 403) for deleted items and other people's drafts, so their existence is not revealed.
  if (!row || row.status === 'deleted' || (row.status === 'draft' && row.authorId !== user.id))
    throw notFound();
  return buildDetail(db, user, row);
}

export function buildDetail(db: Conn, user: CurrentUser, row: ItemRow): ItemDetailDto {
  const reviews = reviewsForItems(db, [row.id]);
  const audit = auditForItem(db, row.id);
  const revisions = auditRevisions(audit);
  const latest = latestVerdicts(toReviewRows(reviews));
  const missingIds =
    row.reviewerId === null ? [] : computeReviewStatus(row.reviewerId, latest).missing;
  const reviewerIds = new Set<number>([
    ...latest.keys(),
    ...(row.reviewerId === null ? [] : [row.reviewerId]),
  ]);
  const names = loadNames(db, [
    row.authorId,
    ...reviewerIds,
    ...missingIds,
    ...audit.map((a) => a.actorId),
  ]);
  const dto = toItemDto(row, user, reviews, names);
  return {
    ...dto,
    reviewers: [...reviewerIds].map((id) => ({
      id,
      name: names.get(id) ?? 'Unknown',
      assigned: id === row.reviewerId,
      verdict: latest.get(id) ?? null,
    })),
    missing: missingIds.map((id) => nameOf(names, id)),
    audit: audit.map((a, i): AuditDto => ({
      id: a.id,
      type: a.type,
      actor: nameOf(names, a.actorId),
      fromStatus: a.fromStatus,
      toStatus: a.toStatus,
      comment: a.comment,
      changes: a.changes,
      version: a.version,
      revision: revisions[i]!,
      createdAt: a.createdAt.toISOString(),
    })),
  };
}

// ---------------------------------------------------------------- writes

function mapDomainError(e: unknown): unknown {
  if (!(e instanceof DomainError)) return e;
  if (e.kind === 'forbidden') return forbidden(e.reason ?? 'NOT_AUTHOR');
  return e.kind === 'invalid_reviewer' ? invalidReviewer() : invalidTransition();
}

const isVisibleTo = (row: ItemRow, user: CurrentUser) =>
  row.status !== 'deleted' && (row.status !== 'draft' || row.authorId === user.id);

/** 404 → 409, the first two checks of every write. Returns the item as the caller may see it. */
function loadForWrite(tx: Conn, user: CurrentUser, id: number, expectedVersion: number): ItemRow {
  const row = findItem(tx, id);
  if (!row || !isVisibleTo(row, user)) throw notFound();
  if (row.version !== expectedVersion) throw versionConflict(buildDetail(tx, user, row));
  return row;
}

export function createItem(
  db: Db,
  clock: Clock,
  user: CurrentUser,
  input: CreateItemInput,
): ItemDto {
  if (user.role !== 'creator') throw forbidden('NOT_CREATOR');
  const now = clock();
  const row = db.transaction((tx) => {
    const item = insertItem(tx, {
      ...input,
      status: 'draft',
      version: 1,
      authorId: user.id,
      createdAt: now,
      updatedAt: now,
    });
    insertAudit(tx, {
      itemId: item.id,
      actorId: user.id,
      type: 'transition',
      fromStatus: null,
      toStatus: 'draft',
      version: 1,
      createdAt: now,
    });
    return item;
  });
  return toDtos(db, user, [row])[0]!;
}

/** One move inside the caller's transaction: 404 → 409 → 422 → 403, then the write. */
function applyInTx(
  tx: Conn,
  now: Date,
  user: CurrentUser,
  id: number,
  body: ActionBody,
): ItemDetailDto {
  const row = loadForWrite(tx, user, id, body.expectedVersion);
  const reviews = toReviewRows(reviewsForItems(tx, [id]));
  const candidate = 'reviewerId' in body ? findUserById(tx, body.reviewerId) : undefined;
  let decision;
  try {
    decision = decide({
      item: toState(row),
      actor: toActor(user),
      body,
      reviews,
      newReviewer:
        candidate === undefined
          ? undefined
          : candidate && {
              id: candidate.id,
              role: candidate.role,
              active: !candidate.deactivatedAt,
            },
    });
  } catch (e) {
    throw mapDomainError(e);
  }

  const version = row.version + 1;
  if (decision.review) {
    insertReview(tx, {
      itemId: id,
      reviewerId: user.id,
      ...decision.review,
      itemVersion: version,
      revision: row.revision,
      createdAt: now,
    });
  }
  const changed = updateItemIfVersion(tx, id, row.version, {
    status: decision.to,
    reviewerId: decision.reviewerId,
    ...revisionAfter(row, body.action),
    updatedAt: now,
  });
  if (!changed) throw versionConflict(buildDetail(tx, user, findItem(tx, id) ?? row));

  const reviewerChange =
    decision.reviewerId !== row.reviewerId && decision.reviewerId !== null
      ? {
          reviewer: {
            from: row.reviewerId === null ? '' : (findUserById(tx, row.reviewerId)?.name ?? ''),
            to: candidate?.name ?? '',
          },
        }
      : null;
  insertAudit(tx, {
    itemId: id,
    actorId: user.id,
    ...auditFields(decision.audit),
    changes: reviewerChange,
    version,
    createdAt: now,
  });
  return buildDetail(tx, user, findItem(tx, id)!);
}

export function applyAction(
  db: Db,
  clock: Clock,
  user: CurrentUser,
  id: number,
  body: ActionBody,
): ItemDetailDto {
  const now = clock();
  return db.transaction((tx) => applyInTx(tx, now, user, id, body));
}

/** Approve many items in ONE transaction: the first failure rolls everything back and names the item. */
export function batchApprove(
  db: Db,
  clock: Clock,
  user: CurrentUser,
  input: { items: { id: number; expectedVersion: number }[]; comment?: string },
): ItemDetailDto[] {
  const now = clock();
  return db.transaction((tx) =>
    input.items.map(({ id, expectedVersion }) => {
      try {
        return applyInTx(tx, now, user, id, {
          action: 'approve',
          expectedVersion,
          comment: input.comment,
        });
      } catch (e) {
        throw e instanceof AppError
          ? new AppError(e.code, e.message, { ...e.extra, itemId: id })
          : e;
      }
    }),
  );
}

const auditFields = (a: {
  type: 'transition' | 'review' | 'assign';
  from: ItemRow['status'] | null;
  to: ItemRow['status'];
  comment: string | null;
}) => ({
  type: a.type,
  fromStatus: a.from,
  toStatus: a.to,
  comment: a.comment,
});

const EDIT_FIELDS = ['title', 'description', 'assetUrls'] as const;
// The audit trail stores text; asset lists are shown one per line.
const asText = (v: string | string[]) => (Array.isArray(v) ? v.join('\n') : v);

export function editItem(
  db: Db,
  clock: Clock,
  user: CurrentUser,
  id: number,
  body: EditItemInput,
): ItemDto {
  const now = clock();
  return db.transaction((tx) => {
    const row = loadForWrite(tx, user, id, body.expectedVersion);
    if (row.authorId !== user.id) throw forbidden('NOT_AUTHOR');
    if (!EDITABLE_FROM.includes(row.status))
      throw invalidTransition('This item can no longer be edited.');

    const changes: Record<string, { from: string; to: string }> = {};
    const patch: Partial<Pick<EditItemInput, (typeof EDIT_FIELDS)[number]>> = {};
    for (const f of EDIT_FIELDS) {
      const next = body[f];
      if (next === undefined) continue;
      const [from, to] = [asText(row[f]), asText(next)];
      if (from !== to) {
        changes[f] = { from, to };
        Object.assign(patch, { [f]: next });
      }
    }
    if (Object.keys(changes).length === 0) return toDtos(db, user, [row])[0]!;

    if (!updateItemIfVersion(tx, id, row.version, { ...patch, edited: true, updatedAt: now })) {
      throw versionConflict(buildDetail(tx, user, findItem(tx, id) ?? row));
    }
    insertAudit(tx, {
      itemId: id,
      actorId: user.id,
      type: 'edit',
      changes,
      version: row.version + 1,
      createdAt: now,
    });
    return toDtos(tx, user, [findItem(tx, id)!])[0]!;
  });
}
