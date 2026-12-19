import pino from 'pino';
import { app } from './app.js';
import { env } from './config/env.js';
import { pool } from './database/pool.js';

const logger = pino({ level: env.nodeEnv === 'production' ? 'info' : 'debug' });
const server = app.listen(env.port, () => {
  logger.info({ port: env.port, environment: env.nodeEnv }, 'Knowledge base API started');
});

const shutdown = (signal) => {
  logger.info({ signal }, 'Shutting down server');
  server.close((error) => {
    if (error) {
      logger.error({ err: error }, 'Server shutdown failed');
      process.exitCode = 1;
      return;
    }

    pool.end()
      .then(() => {
        process.exitCode = 0;
      })
      .catch((poolError) => {
        logger.error({ err: poolError }, 'Database pool shutdown failed');
        process.exitCode = 1;
      });
  });

  setTimeout(() => {
    logger.error('Graceful shutdown timed out');
    process.exit(1);
  }, 10_000).unref();
};

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
