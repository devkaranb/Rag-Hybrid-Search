import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  CORS_ORIGINS: z.string().default(''),
  DATABASE_HOST: z.string().default('127.0.0.1'),
  DATABASE_PORT: z.coerce.number().int().min(1).max(65535).default(5432),
  DATABASE_NAME: z.string().min(1).default('ragdb'),
  DATABASE_USER: z.string().min(1).default('raguser'),
  DATABASE_PASSWORD: z.string().min(1),
  OLLAMA_BASE_URL: z.string().url().default('http://127.0.0.1:11434'),
  EMBEDDING_MODEL: z.string().min(1).default('embeddinggemma:300m'),
  GEMINI_API_KEY: z.string().default(''),
  GEMINI_MODEL: z.string().min(1).default('gemini-3.8-flash'),
  GEMINI_THINKING_LEVEL: z.enum(['low', 'medium', 'high']).default('low'),
  ADMIN_USERNAME: z.string().trim().min(1).default('admin'),
  ADMIN_PASSWORD_HASH: z.string().default(''),
  SESSION_SECRET: z.string().default('').refine((value) => value.length === 0 || value.length >= 32, 'SESSION_SECRET must be at least 32 characters.'),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error('Invalid environment configuration:', result.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = {
  nodeEnv: result.data.NODE_ENV,
  port: result.data.PORT,
  corsOrigins: result.data.CORS_ORIGINS
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  database: {
    host: result.data.DATABASE_HOST,
    port: result.data.DATABASE_PORT,
    name: result.data.DATABASE_NAME,
    user: result.data.DATABASE_USER,
    password: result.data.DATABASE_PASSWORD,
  },
  ollama: {
    baseUrl: result.data.OLLAMA_BASE_URL.replace(/\/$/, ''),
    embeddingModel: result.data.EMBEDDING_MODEL,
  },
  gemini: {
    apiKey: result.data.GEMINI_API_KEY,
    model: result.data.GEMINI_MODEL,
    thinkingLevel: result.data.GEMINI_THINKING_LEVEL.toUpperCase(),
  },
  admin: {
    username: result.data.ADMIN_USERNAME,
    passwordHash: result.data.ADMIN_PASSWORD_HASH,
    sessionSecret: result.data.SESSION_SECRET,
  },
};
