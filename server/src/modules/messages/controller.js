export function createMessagesController(messagesService) {
  return {
    async listMessages(req, res) {
      const items = await messagesService.listMessages();
      res.json({ items });
    },

    async deleteMessage(req, res) {
      await messagesService.deleteMessage({
        id: req.params.id,
        actor: req.user,
        req,
      });
      res.json({ ok: true });
    },

    async listNewsletter(req, res) {
      const items = await messagesService.listNewsletterSubscribers();
      res.json({ items });
    },

    async deleteNewsletter(req, res) {
      await messagesService.deleteNewsletterSubscriber({
        id: req.params.id,
        actor: req.user,
        req,
      });
      res.json({ ok: true });
    },
  };
}
