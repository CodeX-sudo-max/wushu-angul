export function createSettingsController(settingsService) {
  return {
    getContentSchema(req, res) {
      res.json(settingsService.getContentSchema());
    },

    async getSummary(req, res) {
      const summary = await settingsService.getAdminSummary(req.user.permissions);
      res.json(summary);
    },

    async getSettings(req, res) {
      const result = await settingsService.getSettings();
      res.json(result);
    },

    async updateLook(req, res) {
      const settings = await settingsService.updateLook({
        body: req.body,
        actor: req.user,
        req,
      });
      res.json({ settings });
    },

    async updateSystem(req, res) {
      const settings = await settingsService.updateSystem({
        body: req.body,
        actor: req.user,
        req,
      });
      res.json({ settings });
    },

    async updateNavbar(req, res) {
      const settings = await settingsService.updateNavbar({
        body: req.body,
        actor: req.user,
        req,
      });
      res.json({ settings });
    },
  };
}
