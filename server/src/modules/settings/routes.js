import express from 'express';
import {
  requireAnyPermission,
  requireAuth,
  requirePermission,
} from '../../middleware/permissions.js';
import { createSettingsController } from './controller.js';
import { createSettingsService } from './service.js';

export function createSettingsRoutes({ store, auditService }) {
  const service = createSettingsService({ store, auditService });
  const controller = createSettingsController(service);
  const router = express.Router();

  router.get('/content-schema', requireAuth, controller.getContentSchema);
  router.get('/summary', requireAuth, controller.getSummary);
  router.get(
    '/settings',
    requireAnyPermission([
      'look.view',
      'look.edit',
      'settings.view',
      'settings.edit',
      'navbar.view',
      'navbar.edit',
    ]),
    controller.getSettings,
  );
  router.put('/settings/look', requirePermission('look.edit'), controller.updateLook);
  router.put('/settings/system', requirePermission('settings.edit'), controller.updateSystem);
  router.put('/settings/navbar', requirePermission('navbar.edit'), controller.updateNavbar);

  return router;
}
