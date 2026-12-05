import type { ActiveList, AuditDto, ItemDetailDto, ItemDto, Page } from '@upview/shared';
import { normalizeQuery } from '@upview/shared';
import { allowedActions } from '../domain/allowed';
import type { Actor, ItemState } from '../domain/moves';
import { computeReviewStatus, latestVerdicts, type ReviewRow } from '../domain/reviews';
import type { Db } from '../db/client';
import { notFound } from '../errors';
import { auditForItem } from '../repositories/audit';
import { findItem, listActiveItems, listPublishedItems, type ItemRow } from '../repositories/items';
import { reviewsForItems, type ReviewRecord } from '../repositories/reviews';
import { findUsersByIds } from '../repositories/users';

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

function loadNames(db: Db, ids: Iterable<number>): Names {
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
    assetUrl: row.assetUrl,
    status: row.status,
    version: row.version,
    author: nameOf(names, row.authorId),
    reviewer: row.reviewerId === null ? null : nameOf(names, row.reviewerId),
    approvals: latest.filter((v) => v === 'approve').length,
    changeRequests: latest.filter((v) => v === 'request_changes').length,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    allowedActions: allowedActions(toState(row), toActor(actor), rows),
  };
}

function toDtos(db: Db, user: CurrentUser, rows: ItemRow[]): ItemDto[] {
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

export function listPublished(
  db: Db,
  user: CurrentUser,
  q: { page: number; pageSize: number; q?: string },
): Page<ItemDto> {
  const nq = q.q ? normalizeQuery(q.q) : undefined;
  const { rows, total } = listPublishedItems(db, {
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

export function buildDetail(db: Db, user: CurrentUser, row: ItemRow): ItemDetailDto {
  const reviews = reviewsForItems(db, [row.id]);
  const audit = auditForItem(db, row.id);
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
    audit: audit.map((a): AuditDto => ({
      id: a.id,
      type: a.type,
      actor: nameOf(names, a.actorId),
      fromStatus: a.fromStatus,
      toStatus: a.toStatus,
      comment: a.comment,
      changes: a.changes,
      version: a.version,
      createdAt: a.createdAt.toISOString(),
    })),
  };
}
