import { Router } from 'express';
import { z } from 'zod';
import {
  actionBodySchema,
  batchActionSchema,
  activeQuerySchema,
  createItemSchema,
  editItemSchema,
  publishedQuerySchema,
  type ActionBody,
  type BatchAction,
  type CreateItemInput,
  type EditItemInput,
} from '@upview/shared';
import type { Deps } from '../app';
import { notFound } from '../errors';
import type { Events } from '../services/events';
import { validate } from '../middleware/validate';
import {
  applyAction,
  batchApprove,
  createItem,
  editItem,
  getDetail,
  listActive,
  listPublished,
} from '../services/items';

const listQuery = z.union([activeQuerySchema, publishedQuerySchema]);

export const parseId = (raw: string | string[] | undefined) => {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw notFound();
  return id;
};

export function itemsRouter({ db, clock, events }: Deps & { events: Events }) {
  const r = Router();
  // Published after the transaction committed. Drafts stay private to their author.
  const announce = (
    i: { id: number; version: number; status: string; author: { id: number } },
    left?: boolean,
  ) =>
    events.publish({
      id: i.id,
      version: i.version,
      authorId: i.author.id,
      audience: left || (i.status !== 'draft' && i.status !== 'deleted') ? 'all' : 'author',
    });

  r.get('/', validate(listQuery, 'query'), (req, res) => {
    const q = req.valid as z.infer<typeof listQuery>;
    res.json('scope' in q ? listActive(db, req.user!) : listPublished(db, req.user!, q));
  });

  r.get('/:id', (req, res) => {
    res.json(getDetail(db, req.user!, parseId(req.params.id)));
  });

  r.post('/', validate(createItemSchema, 'body'), (req, res) => {
    const item = createItem(db, clock, req.user!, req.valid as CreateItemInput);
    announce(item);
    res.status(201).json(item);
  });

  r.patch('/:id', validate(editItemSchema, 'body'), (req, res) => {
    const item = editItem(db, clock, req.user!, parseId(req.params.id), req.valid as EditItemInput);
    announce(item);
    res.json(item);
  });

  r.post('/batch-actions', validate(batchActionSchema, 'body'), (req, res) => {
    const data = batchApprove(db, clock, req.user!, req.valid as BatchAction);
    data.forEach((i) => announce(i));
    res.json({ data });
  });

  r.post('/:id/actions', validate(actionBodySchema, 'body'), (req, res) => {
    const body = req.valid as ActionBody;
    const item = applyAction(db, clock, req.user!, parseId(req.params.id), body);
    // A withdrawal puts the item back to Draft: everyone else must learn it left their board.
    announce(item, body.action === 'withdraw');
    res.json(item);
  });

  return r;
}
