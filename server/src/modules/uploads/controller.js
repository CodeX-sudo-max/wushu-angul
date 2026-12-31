export function createUploadsController(uploadsService) {
  return {
    async upload(req, res, next) {
      try {
        const file = await uploadsService.upload({
          body: req.body,
          actor: req.user,
          req,
        });
        res.status(201).json({ file });
      } catch (error) {
        next(error);
      }
    },

    async remove(req, res, next) {
      try {
        const result = await uploadsService.remove({
          body: req.body,
          actor: req.user,
          req,
        });
        res.json(result);
      } catch (error) {
        next(error);
      }
    },
  };
}
