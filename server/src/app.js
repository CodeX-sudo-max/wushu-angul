import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { defaultStore } from './data/store.js';
import { createSessionManager } from './middleware/auth.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createRateLimiter } from './middleware/rateLimit.js';
import { createAuditRoutes } from './modules/audit/routes.js';
import { createAuthRouter } from './modules/auth/router.js';
import { createContentRouter } from './modules/content/router.js';
import { createMessagesRoutes } from './modules/messages/routes.js';
import { createPublicRouter } from './modules/public/router.js';
import { createRolesRoutes } from './modules/roles/routes.js';
import { createSettingsRoutes } from './modules/settings/routes.js';
import { createUploadsRoutes } from './modules/uploads/routes.js';
import { createUsersRoutes } from './modules/users/routes.js';
import healthRouter from './routes/health.js';
import { createAuditService } from './services/auditService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp(options = {}) {
  const store = options.store || defaultStore;
  const auditService = createAuditService(store);
  const sessionManager = createSessionManager(store);

  const loginRateLimiter = createRateLimiter({
    windowMs: options.rateWindowMs || 15 * 60 * 1000,
    max: options.loginRateMax || 30,
    message: 'Too many login attempts. Please wait and try again.',
  });
  const formRateLimiter = createRateLimiter({
    windowMs: options.rateWindowMs || 15 * 60 * 1000,
    max: options.formRateMax || 25,
    message: 'Too many submissions. Please wait a few minutes before sending another.',
  });
  const uploadRateLimiter = createRateLimiter({
    windowMs: options.rateWindowMs || 15 * 60 * 1000,
    max: options.uploadRateMax || 40,
    message: 'Upload rate limit reached. Please wait before uploading more files.',
  });

  const app = express();
  app.set('trust proxy', 1);

  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '35mb' }));
  app.use(
    '/uploads',
    express.static(env.uploadDir, {
      setHeaders: (res, filePath) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        if (filePath.toLowerCase().endsWith('.pdf')) {
          res.setHeader('Content-Disposition', 'attachment');
        }
      },
    }),
  );
  app.use(sessionManager.authenticate);

  app.use('/api/health', healthRouter);
  app.use(
    '/api/auth',
    createAuthRouter({ store, sessionManager, auditService, loginRateLimiter }),
  );
  app.use('/api/public', createPublicRouter({ store, auditService, formRateLimiter }));
  app.use('/api/content', createContentRouter({ store, auditService }));
  app.use('/api/admin', createMessagesRoutes({ store, auditService }));
  app.use('/api/admin', createUsersRoutes({ store, sessionManager, auditService }));
  app.use('/api/admin', createRolesRoutes({ store, auditService }));
  app.use('/api/admin', createSettingsRoutes({ store, auditService }));
  app.use('/api/admin', createAuditRoutes({ auditService }));
  app.use('/api/admin', createUploadsRoutes({ store, auditService, uploadRateLimiter }));

  // Serve built frontend in production on the same origin (SOP Field Notes: Safari/iPhone cookie fix)
  const clientDist = path.resolve(__dirname, '..', '..', 'client', 'dist');
  if (env.isProduction && fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get(/^(?!\/api\/|\/uploads\/).*/, (req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use(errorHandler);
  return { app, store, auditService, sessionManager };
}
