import express from 'express';
import { requireAnyPermission, requirePermission } from '../../middleware/permissions.js';
import { createUsersController } from './controller.js';
import { createUsersService } from './service.js';

export function createUsersRoutes({ store, sessionManager, auditService }) {
  const service = createUsersService({ store, sessionManager, auditService });
  const controller = createUsersController(service);
  const router = express.Router();

  router.get('/users', requirePermission('users.view'), controller.list);
  router.post('/users', requirePermission('users.create'), controller.create);
  router.patch('/users/:id', requirePermission('users.edit'), controller.update);
  router.patch(
    '/users/:id/visibility',
    requirePermission('users.hide'),
    controller.toggleVisibility,
  );
  router.delete('/users/:id', requirePermission('users.delete'), controller.remove);
  router.post(
    '/users/:id/reset-password',
    requireAnyPermission(['users.edit', 'users.manage']),
    controller.resetPassword,
  );

  return router;
}
