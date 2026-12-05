import { Router } from 'express';
import { z } from 'zod';
import { activeQuerySchema, publishedQuerySchema } from '@upview/shared';
import type { Deps } from '../app';
import { notFound } from '../errors';
import { validate } from '../middleware/validate';
import { getDetail, listActive, listPublished } from '../services/items';

const listQuery = z.union([activeQuerySchema, publishedQuerySchema]);

export const parseId = (raw: string | string[] | undefined) => {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw notFound();
  return id;
};

export function itemsRouter({ db }: Deps) {
  const r = Router();

  r.get('/', validate(listQuery, 'query'), (req, res) => {
    const q = req.valid as z.infer<typeof listQuery>;
    res.json('scope' in q ? listActive(db, req.user!) : listPublished(db, req.user!, q));
  });

  r.get('/:id', (req, res) => {
    res.json(getDetail(db, req.user!, parseId(req.params.id)));
  });

  return r;
}
