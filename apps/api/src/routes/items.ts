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

export function itemsRouter({ db, clock }: Deps) {
  const r = Router();

  r.get('/', validate(listQuery, 'query'), (req, res) => {
    const q = req.valid as z.infer<typeof listQuery>;
    res.json('scope' in q ? listActive(db, req.user!) : listPublished(db, req.user!, q));
  });

  r.get('/:id', (req, res) => {
    res.json(getDetail(db, req.user!, parseId(req.params.id)));
  });

  r.post('/', validate(createItemSchema, 'body'), (req, res) => {
    res.status(201).json(createItem(db, clock, req.user!, req.valid as CreateItemInput));
  });

  r.patch('/:id', validate(editItemSchema, 'body'), (req, res) => {
    res.json(editItem(db, clock, req.user!, parseId(req.params.id), req.valid as EditItemInput));
  });

  r.post('/batch-actions', validate(batchActionSchema, 'body'), (req, res) => {
    res.json({ data: batchApprove(db, clock, req.user!, req.valid as BatchAction) });
  });

  r.post('/:id/actions', validate(actionBodySchema, 'body'), (req, res) => {
    res.json(applyAction(db, clock, req.user!, parseId(req.params.id), req.valid as ActionBody));
  });

  return r;
}
