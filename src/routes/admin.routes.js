import { Router } from 'express';
import multer from 'multer';
import { createHash } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../config/env.js';
import { verifyAdminCredentials } from '../services/admin-password.service.js';
import { ingestDocumentBuffer } from '../services/document-ingestion.service.js';
import { DocumentInputError, MAX_DOCUMENT_BYTES } from '../services/document-extractor.service.js';
import { deleteDocument, listDocuments } from '../repositories/document.repository.js';

export const adminRouter = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_DOCUMENT_BYTES, files: 1, fields: 4 },
});
const uploadDirectory = path.resolve(process.cwd(), 'uploads');

const loginSchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(512),
}).strict();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => res.status(429).render('admin/login', {
    pageTitle: 'Admin sign in',
    error: 'Too many sign-in attempts. Wait 15 minutes before trying again.',
  }),
});

function isConfigured() {
  return Boolean(env.admin.sessionSecret && env.admin.passwordHash);
}

function renderLogin(res, { status = 200, error = null } = {}) {
  return res.status(status).render('admin/login', {
    pageTitle: 'Admin sign in',
    error: error ?? (!isConfigured() ? 'Admin sign-in is not configured. Set ADMIN_PASSWORD_HASH and SESSION_SECRET in .env.' : null),
  });
}

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => error ? reject(error) : resolve());
  });
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => error ? reject(error) : resolve());
  });
}

function destroySession(req) {
  return new Promise((resolve, reject) => {
    if (!req.session) return resolve();
    req.session.destroy((error) => error ? reject(error) : resolve());
  });
}

function requireAdmin(req, res, next) {
  if (!isConfigured()) return renderLogin(res, { status: 503 });
  if (req.session?.admin?.authenticated) return next();
  return res.redirect('/admin/login');
}

async function renderDashboard(req, res, { status = 200, message = null, error = null } = {}) {
  const documents = await listDocuments();
  return res.status(status).render('admin/dashboard', {
    pageTitle: 'Admin dashboard',
    username: req.session.admin.username,
    documents,
    message,
    error,
  });
}

function receiveDocument(req, res, next) {
  upload.single('document')(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      return renderDashboard(req, res, {
        status,
        error: status === 413 ? 'The file exceeds the 10 MB size limit.' : 'Choose one PDF or .txt file to upload.',
      }).catch(next);
    }
    return next(error);
  });
}

adminRouter.get('/login', (req, res) => {
  if (isConfigured() && req.session?.admin?.authenticated) return res.redirect('/admin');
  return renderLogin(res, { status: isConfigured() ? 200 : 503 });
});

adminRouter.post('/login', loginLimiter, async (req, res, next) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return renderLogin(res, { status: 400, error: 'Enter your username and password.' });
  if (!isConfigured() || !req.session) return renderLogin(res, { status: 503 });

  try {
    const authenticated = await verifyAdminCredentials(parsed.data.username, parsed.data.password);
    if (!authenticated) return renderLogin(res, { status: 401, error: 'Username or password is incorrect.' });

    await regenerateSession(req);
    req.session.admin = { authenticated: true, username: env.admin.username };
    await saveSession(req);
    return res.redirect('/admin');
  } catch (error) {
    return next(error);
  }
});

adminRouter.post('/logout', requireAdmin, async (req, res, next) => {
  try {
    await destroySession(req);
    res.clearCookie('rag.admin.sid', {
      path: '/admin',
      httpOnly: true,
      secure: env.nodeEnv === 'production',
      sameSite: 'lax',
    });
    return res.redirect('/admin/login');
  } catch (error) {
    return next(error);
  }
});

adminRouter.get('/', requireAdmin, async (req, res, next) => {
  try {
    const message = req.query.upload === 'completed'
      ? 'Document uploaded and indexed.'
      : req.query.upload === 'skipped'
        ? 'This document is already in the knowledge base.'
        : req.query.deleted === '1'
          ? 'Document and its searchable chunks were deleted.'
          : null;
    await renderDashboard(req, res, { message });
  } catch (error) {
    next(error);
  }
});

adminRouter.post('/documents', requireAdmin, receiveDocument, async (req, res, next) => {
  let storedPath;
  let createdUpload = false;
  try {
    if (!req.file) return renderDashboard(req, res, { status: 400, error: 'Choose a PDF or .txt file to upload.' });

    const originalFilename = path.basename(req.file.originalname);
    const extension = path.extname(originalFilename).toLowerCase();
    if (!['.pdf', '.txt'].includes(extension)) {
      return renderDashboard(req, res, { status: 400, error: 'Unsupported file type. Upload a PDF or .txt file.' });
    }

    const contentHash = createHash('sha256').update(req.file.buffer).digest('hex');
    const storedFilename = `${contentHash}${extension}`;
    const storageKey = `uploads:${storedFilename}`;
    storedPath = path.join(uploadDirectory, storedFilename);
    await mkdir(uploadDirectory, { recursive: true });
    try {
      await writeFile(storedPath, req.file.buffer, { flag: 'wx' });
      createdUpload = true;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }

    const result = await ingestDocumentBuffer({
      buffer: req.file.buffer,
      originalFilename,
      storageKey,
    });
    if (result.skipped && result.storageKey !== storageKey && createdUpload) {
      await unlink(storedPath).catch(() => {});
    }
    return res.redirect(`/admin?upload=${result.skipped ? 'skipped' : 'completed'}`);
  } catch (error) {
    if (error instanceof DocumentInputError) {
      if (createdUpload && storedPath) await unlink(storedPath).catch(() => {});
      return renderDashboard(req, res, { status: error.statusCode, error: error.message });
    }
    req.log.error({ err: error }, 'Admin document upload or ingestion failed');
    try {
      return await renderDashboard(req, res, {
        status: 503,
        error: 'The document could not be uploaded or indexed. Check that PostgreSQL and Ollama are available, then upload the file again to retry.',
      });
    } catch (renderError) {
      return next(renderError);
    }
  }
});

adminRouter.post('/documents/:id/delete', requireAdmin, async (req, res, next) => {
  const parsedId = z.string().uuid().safeParse(req.params.id);
  if (!parsedId.success) return renderDashboard(req, res, { status: 400, error: 'Invalid document identifier.' });

  try {
    const document = await deleteDocument(parsedId.data);
    if (!document) return renderDashboard(req, res, { status: 404, error: 'Document was not found.' });

    if (document.storage_key.startsWith('uploads:')) {
      const storedFilename = document.storage_key.slice('uploads:'.length);
      if (/^[a-f0-9]{64}\.(pdf|txt)$/i.test(storedFilename)) {
        await unlink(path.join(uploadDirectory, storedFilename)).catch((error) => {
          if (error.code !== 'ENOENT') throw error;
        });
      }
    }
    return res.redirect('/admin?deleted=1');
  } catch (error) {
    return next(error);
  }
});
