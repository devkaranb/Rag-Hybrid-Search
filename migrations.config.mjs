import 'dotenv/config';

export default {
  'database-url-var': {
    host: process.env.DATABASE_HOST ?? '127.0.0.1',
    port: Number(process.env.DATABASE_PORT ?? 5432),
    database: process.env.DATABASE_NAME,
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
  },
  'migrations-dir': 'migrations',
  'migrations-table': 'pgmigrations',
};
