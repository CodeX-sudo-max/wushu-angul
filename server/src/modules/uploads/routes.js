import express from 'express';
import { UPLOAD_PERMISSIONS } from '../../config/contentSchema.js';
import { requireAnyPermission } from '../../middleware/permissions.js';
import { createUploadsController } from './controller.js';
import { createUploadsService } from './service.js';

export function createUploadsRoutes({ store, auditService, uploadRateLimiter }) {
  const service = createUploadsService({ store, auditService });
  const controller = createUploadsController(service);
  const router = express.Router();

  router.post(
    '/upload',
    uploadRateLimiter,
    requireAnyPermission(UPLOAD_PERMISSIONS),
    express.json({ limit: '35mb' }),
    controller.upload,
  );
  router.delete('/upload', requireAnyPermission(UPLOAD_PERMISSIONS), controller.remove);

  return router;
}
