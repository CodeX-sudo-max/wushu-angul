export function createRolesController(rolesService) {
  return {
    getPermissions(req, res) {
      res.json(rolesService.getPermissionsCatalog());
    },

    async list(req, res) {
      const roles = await rolesService.listRoles();
      res.json({ roles });
    },

    async create(req, res) {
      const role = await rolesService.createRole({
        body: req.body,
        actor: req.user,
        req,
      });
      res.status(201).json({ role });
    },

    async update(req, res) {
      const role = await rolesService.updateRole({
        id: req.params.id,
        body: req.body,
        actor: req.user,
        req,
      });
      res.json({ role });
    },

    async remove(req, res) {
      const affectedUsers = await rolesService.deleteRole({
        id: req.params.id,
        actor: req.user,
        req,
      });
      res.json({ ok: true, affectedUsers });
    },
  };
}
