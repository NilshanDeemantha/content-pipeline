import { systemClock } from './clock';
import { loadConfig } from './config';
import { openDb } from './db/client';
import { createApp } from './app';
import { createLogger } from './logger';
import { createEvents } from './services/events';

const config = loadConfig(process.env);
const logger = createLogger(config);
const { db, close } = openDb(config.DATABASE_URL);
const events = createEvents();
const app = createApp({ db, clock: systemClock, config, logger, events });

const server = app.listen(config.PORT, () => logger.info(`API listening on :${config.PORT}`));

let shuttingDown = false;
function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`${signal} received, shutting down`);
  // End open SSE streams first so server.close() finishes cleanly instead of waiting on them.
  events.disconnectAll();
  server.close(() => {
    close();
    process.exit(0);
  });
  server.closeIdleConnections();
  setTimeout(() => {
    close();
    process.exit(1);
  }, 10_000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
