export function createUsersController(usersService) {
  return {
    async list(req, res, next) {
      try {
        const users = await usersService.listUsers();
        res.json({ users });
      } catch (error) {
        next(error);
      }
    },

    async create(req, res, next) {
      try {
        const user = await usersService.createUser({
          body: req.body,
          actor: req.user,
          req,
        });
        res.status(201).json({ user });
      } catch (error) {
        next(error);
      }
    },

    async update(req, res, next) {
      try {
        const user = await usersService.updateUser({
          id: req.params.id,
          body: req.body,
          actor: req.user,
          req,
        });
        res.json({ user });
      } catch (error) {
        next(error);
      }
    },

    async toggleVisibility(req, res, next) {
      try {
        const user = await usersService.toggleVisibility({
          id: req.params.id,
          isActive: req.body?.isActive,
          actor: req.user,
          req,
        });
        res.json({ user });
      } catch (error) {
        next(error);
      }
    },

    async remove(req, res, next) {
      try {
        await usersService.deleteUser({
          id: req.params.id,
          actor: req.user,
          req,
        });
        res.json({ ok: true });
      } catch (error) {
        next(error);
      }
    },

    async resetPassword(req, res, next) {
      try {
        const message = await usersService.resetPassword({
          id: req.params.id,
          actor: req.user,
          req,
        });
        res.json({ ok: true, message });
      } catch (error) {
        next(error);
      }
    },
  };
}
