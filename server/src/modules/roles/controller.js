export function createRolesController(rolesService) {
  return {
    getPermissions(req, res) {
      res.json(rolesService.getPermissionsCatalog());
    },

    async list(req, res, next) {
      try {
        const roles = await rolesService.listRoles();
        res.json({ roles });
      } catch (error) {
        next(error);
      }
    },

    async create(req, res, next) {
      try {
        const role = await rolesService.createRole({
          body: req.body,
          actor: req.user,
          req,
        });
        res.status(201).json({ role });
      } catch (error) {
        next(error);
      }
    },

    async update(req, res, next) {
      try {
        const role = await rolesService.updateRole({
          id: req.params.id,
          body: req.body,
          actor: req.user,
          req,
        });
        res.json({ role });
      } catch (error) {
        next(error);
      }
    },

    async remove(req, res, next) {
      try {
        const affectedUsers = await rolesService.deleteRole({
          id: req.params.id,
          actor: req.user,
          req,
        });
        res.json({ ok: true, affectedUsers });
      } catch (error) {
        next(error);
      }
    },
  };
}
