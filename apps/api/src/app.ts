import express, { Router } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import type { Clock } from './clock';
import type { Config } from './config';
import type { Db } from './db/client';
import { createLogger, type Logger } from './logger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { requestId } from './middleware/requestId';
import { authRouter } from './routes/auth';
import { csrf } from './middleware/csrf';
import { requireAuth } from './middleware/auth';
import { itemsRouter } from './routes/items';
import { healthRouter } from './routes/health';
import { eventsRouter } from './routes/events';
import { createEvents, type Events } from './services/events';
import { reviewersRouter, usersRouter } from './routes/users';
import { uploadFilesRouter, uploadsRouter } from './routes/uploads';

export type Deps = {
  db: Db;
  clock: Clock;
  config: Config;
  logger?: Logger;
  events?: Events;
  /** Lets tests mount extra routes under /api/v1. */
  mount?: (router: Router) => void;
};

export function createApp(deps: Deps): express.Express {
  const logger = deps.logger ?? createLogger(deps.config);
  const events = deps.events ?? createEvents();
  const app = express();
  app.disable('x-powered-by');
  // Browsers reach the API through the Next.js /api rewrite on the same host. Trusting only a
  // loopback proxy makes req.ip the real client (X-Forwarded-For), so rate limits are per person,
  // while a client connecting directly cannot spoof its IP with that header.
  app.set('trust proxy', 'loopback');

  app.use(requestId);
  app.use(pinoHttp({ logger, genReqId: (req) => (req as express.Request).id }));
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));

  const v1 = Router();
  v1.use(healthRouter);
  v1.use('/uploads', uploadFilesRouter(deps.config.UPLOAD_DIR));
  deps.mount?.(v1);
  v1.use(csrf(deps.config));
  v1.use('/auth', authRouter({ ...deps, events }));
  // Everything below needs a signed-in user (and a changed temporary password).
  v1.use(requireAuth(deps.db, deps.clock));
  v1.use('/users', usersRouter({ ...deps, events }));
  v1.use('/items', itemsRouter({ ...deps, events }));
  v1.use('/events', eventsRouter(events));
  v1.use('/reviewers', reviewersRouter(deps));
  v1.use('/uploads', uploadsRouter(deps.config.UPLOAD_DIR));
  app.use('/api/v1', v1);

  app.use(notFoundHandler);
  app.use(errorHandler(logger));
  return app;
}
