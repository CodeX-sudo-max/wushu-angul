export function createSettingsController(settingsService) {
  return {
    getContentSchema(req, res) {
      res.json(settingsService.getContentSchema());
    },

    async getSummary(req, res, next) {
      try {
        const summary = await settingsService.getAdminSummary(req.user.permissions);
        res.json(summary);
      } catch (error) {
        next(error);
      }
    },

    async getSettings(req, res, next) {
      try {
        const result = await settingsService.getSettings();
        res.json(result);
      } catch (error) {
        next(error);
      }
    },

    async updateLook(req, res, next) {
      try {
        const settings = await settingsService.updateLook({
          body: req.body,
          actor: req.user,
          req,
        });
        res.json({ settings });
      } catch (error) {
        next(error);
      }
    },

    async updateSystem(req, res, next) {
      try {
        const settings = await settingsService.updateSystem({
          body: req.body,
          actor: req.user,
          req,
        });
        res.json({ settings });
      } catch (error) {
        next(error);
      }
    },

    async updateNavbar(req, res, next) {
      try {
        const settings = await settingsService.updateNavbar({
          body: req.body,
          actor: req.user,
          req,
        });
        res.json({ settings });
      } catch (error) {
        next(error);
      }
    },
  };
}
