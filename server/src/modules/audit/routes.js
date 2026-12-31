import express from 'express';
import { requirePermission } from '../../middleware/permissions.js';
import { createAuditController } from './controller.js';
import { createAuditQueryService } from './service.js';

export function createAuditRoutes({ auditService }) {
  const service = createAuditQueryService({ auditService });
  const controller = createAuditController(service);
  const router = express.Router();

  router.get('/audit-logs', requirePermission('audit.view'), controller.list);

  return router;
}
