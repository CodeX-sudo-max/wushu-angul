export function createMessagesController(messagesService) {
  return {
    async listMessages(req, res, next) {
      try {
        const items = await messagesService.listMessages();
        res.json({ items });
      } catch (error) {
        next(error);
      }
    },

    async deleteMessage(req, res, next) {
      try {
        await messagesService.deleteMessage({
          id: req.params.id,
          actor: req.user,
          req,
        });
        res.json({ ok: true });
      } catch (error) {
        next(error);
      }
    },

    async listNewsletter(req, res, next) {
      try {
        const items = await messagesService.listNewsletterSubscribers();
        res.json({ items });
      } catch (error) {
        next(error);
      }
    },

    async deleteNewsletter(req, res, next) {
      try {
        await messagesService.deleteNewsletterSubscriber({
          id: req.params.id,
          actor: req.user,
          req,
        });
        res.json({ ok: true });
      } catch (error) {
        next(error);
      }
    },
  };
}
