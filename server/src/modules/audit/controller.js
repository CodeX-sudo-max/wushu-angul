export function createAuditController(auditQueryService) {
  return {
    async list(req, res, next) {
      try {
        const logs = await auditQueryService.listLogs({
          actor: req.query.actor,
          action: req.query.action,
          from: req.query.from,
          to: req.query.to,
          limit: req.query.limit,
        });
        res.json({ logs });
      } catch (error) {
        next(error);
      }
    },
  };
}
