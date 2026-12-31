import { createHttpError } from '../../middleware/roleGuards.js';

export function createMessagesService({ store, auditService }) {
  return {
    listMessages() {
      return store.listCollection('messages');
    },

    async deleteMessage({ id, actor, req }) {
      const removed = await store.deleteCollectionItem('messages', id);
      if (!removed) throw createHttpError(404, 'Message not found.');
      await auditService.record({
        req,
        actor,
        action: 'messages.delete',
        resourceType: 'message',
        resourceId: id,
        summary: `Deleted visitor message from ${removed.fullName || removed.id}`,
        before: removed,
      });
    },

    listNewsletterSubscribers() {
      return store.listCollection('newsletterSubscribers');
    },

    async deleteNewsletterSubscriber({ id, actor, req }) {
      const removed = await store.deleteCollectionItem('newsletterSubscribers', id);
      if (!removed) throw createHttpError(404, 'Subscriber not found.');
      await auditService.record({
        req,
        actor,
        action: 'messages.delete',
        resourceType: 'newsletterSubscriber',
        resourceId: id,
        summary: `Deleted newsletter subscriber ${removed.email || removed.id}`,
        before: removed,
      });
    },
  };
}
