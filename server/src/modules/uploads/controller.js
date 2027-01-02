export function createUploadsController(uploadsService) {
  return {
    async upload(req, res) {
      const file = await uploadsService.upload({
        body: req.body,
        actor: req.user,
        req,
      });
      res.status(201).json({ file });
    },

    async remove(req, res) {
      const result = await uploadsService.remove({
        body: req.body,
        actor: req.user,
        req,
      });
      res.json(result);
    },
  };
}
