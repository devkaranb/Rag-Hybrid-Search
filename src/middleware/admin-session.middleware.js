import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { env } from '../config/env.js';
import { pool } from '../database/pool.js';

const PostgresSessionStore = connectPgSimple(session);

export const adminSessionMiddleware = env.admin.sessionSecret
  ? session({
    name: 'rag.admin.sid',
    secret: env.admin.sessionSecret,
    store: new PostgresSessionStore({
      pool,
      tableName: 'app_sessions',
      schemaName: 'public',
      createTableIfMissing: false,
      pruneSessionInterval: 900,
    }),
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      path: '/admin',
      httpOnly: true,
      secure: env.nodeEnv === 'production',
      sameSite: 'lax',
      maxAge: 8 * 60 * 60 * 1000,
    },
  })
  : null;
