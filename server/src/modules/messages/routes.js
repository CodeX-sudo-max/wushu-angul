import express from 'express';
import { requirePermission } from '../../middleware/permissions.js';
import { createMessagesController } from './controller.js';
import { createMessagesService } from './service.js';

export function createMessagesRoutes({ store, auditService }) {
  const service = createMessagesService({ store, auditService });
  const controller = createMessagesController(service);
  const router = express.Router();

  router.get('/messages', requirePermission('messages.view'), controller.listMessages);
  router.delete('/messages/:id', requirePermission('messages.delete'), controller.deleteMessage);
  router.get('/newsletter', requirePermission('messages.view'), controller.listNewsletter);
  router.delete(
    '/newsletter/:id',
    requirePermission('messages.delete'),
    controller.deleteNewsletter,
  );

  return router;
}
