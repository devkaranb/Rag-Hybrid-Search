import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import { env } from './config/env.js';
import { healthRouter } from './routes/health.routes.js';
import { answerRouter } from './routes/answer.routes.js';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.disable('x-powered-by');
app.set('view engine', 'ejs');
app.set('views', path.join(currentDirectory, 'views'));

app.use(pinoHttp());
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || env.corsOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(null, false);
  },
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(express.static(path.join(currentDirectory, '..', 'public')));
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
}));

app.use('/health', healthRouter);
app.use('/api', answerRouter);

app.use((_req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: 'Route not found',
  });
});

app.use((error, req, res, _next) => {
  req.log.error({ err: error }, 'Request failed');

  const errorStatus = error.statusCode ?? error.status;
  const statusCode = Number.isInteger(errorStatus) && errorStatus >= 400
    ? errorStatus
    : 500;

  res.status(statusCode).json({
    error: statusCode === 500 ? 'Internal Server Error' : 'Request Error',
    message: statusCode === 500 && env.nodeEnv === 'production'
      ? 'An unexpected error occurred.'
      : error.message,
  });
});

export { app };
