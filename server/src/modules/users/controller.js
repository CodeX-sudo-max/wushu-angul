export function createUsersController(usersService) {
  return {
    async list(req, res) {
      const users = await usersService.listUsers();
      res.json({ users });
    },

    async create(req, res) {
      const user = await usersService.createUser({
        body: req.body,
        actor: req.user,
        req,
      });
      res.status(201).json({ user });
    },

    async update(req, res) {
      const user = await usersService.updateUser({
        id: req.params.id,
        body: req.body,
        actor: req.user,
        req,
      });
      res.json({ user });
    },

    async toggleVisibility(req, res) {
      const user = await usersService.toggleVisibility({
        id: req.params.id,
        isActive: req.body?.isActive,
        actor: req.user,
        req,
      });
      res.json({ user });
    },

    async remove(req, res) {
      await usersService.deleteUser({
        id: req.params.id,
        actor: req.user,
        req,
      });
      res.json({ ok: true });
    },

    async resetPassword(req, res) {
      const result = await usersService.resetPassword({
        id: req.params.id,
        actor: req.user,
        req,
      });
      res.json({ ok: true, ...result });
    },
  };
}
