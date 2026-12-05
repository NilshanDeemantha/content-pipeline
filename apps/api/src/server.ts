import { systemClock } from './clock';
import { loadConfig } from './config';
import { openDb } from './db/client';
import { createApp } from './app';
import { createLogger } from './logger';

const config = loadConfig(process.env);
const logger = createLogger(config);
const { db, close } = openDb(config.DATABASE_URL);
const app = createApp({ db, clock: systemClock, config, logger });

const server = app.listen(config.PORT, () => logger.info(`API listening on :${config.PORT}`));

function shutdown(signal: string) {
  logger.info(`${signal} received, shutting down`);
  server.close(() => {
    close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
