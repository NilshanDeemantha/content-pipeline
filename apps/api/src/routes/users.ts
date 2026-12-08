import { Router } from 'express';
import { createUserSchema, type CreateUserInput } from '@upview/shared';
import type { Deps } from '../app';
import { notFound } from '../errors';
import { requireLead } from '../middleware/auth';
import { validate } from '../middleware/validate';
import type { Events } from '../services/events';
import { createUser, deactivateUser, listAllUsers, reviewerChoices } from '../services/users';

const idOf = (raw: string | string[] | undefined) => {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw notFound();
  return id;
};

export function usersRouter({ db, clock, events }: Deps & { events: Events }) {
  const r = Router();
  r.use(requireLead);
  r.get('/', (_req, res) => {
    res.json(listAllUsers(db));
  });
  r.post('/', validate(createUserSchema, 'body'), async (req, res) => {
    res.status(201).json(await createUser(db, clock, req.user!, req.valid as CreateUserInput));
  });
  r.post('/:id/deactivate', (req, res) => {
    const id = idOf(req.params.id);
    res.json(deactivateUser(db, clock, req.user!, id));
    events.disconnect(id);
  });
  return r;
}

export function reviewersRouter({ db }: Deps) {
  const r = Router();
  r.get('/', (_req, res) => {
    res.json(reviewerChoices(db));
  });
  return r;
}
