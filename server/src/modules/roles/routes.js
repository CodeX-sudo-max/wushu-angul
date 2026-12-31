import express from 'express';
import { requireAnyPermission, requirePermission } from '../../middleware/permissions.js';
import { createRolesController } from './controller.js';
import { createRolesService } from './service.js';

export function createRolesRoutes({ store, auditService }) {
  const service = createRolesService({ store, auditService });
  const controller = createRolesController(service);
  const router = express.Router();

  router.get(
    '/permissions',
    requireAnyPermission(['roles.view', 'roles.create', 'roles.edit', 'users.view']),
    controller.getPermissions,
  );
  router.get(
    '/roles',
    requireAnyPermission(['roles.view', 'users.view', 'users.create', 'users.edit']),
    controller.list,
  );
  router.post('/roles', requirePermission('roles.create'), controller.create);
  router.put('/roles/:id', requirePermission('roles.edit'), controller.update);
  router.delete('/roles/:id', requirePermission('roles.delete'), controller.remove);

  return router;
}
