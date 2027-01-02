import { COLLECTION_PREFIXES, getClientContentSchema } from '../../config/contentSchema.js';
import { createHttpError } from '../../middleware/roleGuards.js';
import { cleanString, isValidHexColor, isValidHttpOrLocalUrl } from '../../middleware/validate.js';
import { getActiveStorageMode } from '../../services/storageService.js';

const ALLOWED_FONTS = new Set(['Poppins', 'Inter', 'Plus Jakarta Sans', 'Roboto', 'Montserrat']);

export function createSettingsService({ store, auditService }) {
  return {
    getContentSchema() {
      return getClientContentSchema();
    },

    async getAdminSummary(userPermissions) {
      const perms = new Set(userPermissions || []);
      const collections = {};
      for (const [name, prefix] of Object.entries(COLLECTION_PREFIXES)) {
        if (perms.has(`${prefix}.view`)) {
          const rows = (await store.listCollection(name)) || [];
          collections[name] = {
            total: rows.length,
            hidden: rows.filter((r) => r.isVisible === false).length,
          };
        }
      }

      const summary = { storageMode: getActiveStorageMode(), collections };
      if (perms.has('messages.view')) {
        const [msgs, subs] = await Promise.all([
          store.listCollection('messages'),
          store.listCollection('newsletterSubscribers'),
        ]);
        summary.messagesCount = (msgs || []).length;
        summary.newsletterCount = (subs || []).length;
      }
      if (perms.has('users.view')) {
        const users = await store.listUsers();
        summary.usersCount = users.length;
        summary.activeUsersCount = users.filter((u) => u.isActive).length;
      }
      if (perms.has('roles.view')) {
        const roles = await store.listRoles();
        summary.rolesCount = roles.length;
      }
      return summary;
    },

    async getSettings() {
      const settings = await store.getSettings();
      return { settings, storageMode: getActiveStorageMode() };
    },

    async updateLook({ body, actor, req }) {
      const allowed = {};
      if (body?.siteName !== undefined) {
        const name = cleanString(body.siteName, { maxLength: 100 });
        if (!name) throw createHttpError(400, 'siteName cannot be empty.');
        allowed.siteName = name;
      }
      if (body?.siteLocation !== undefined) {
        allowed.siteLocation = cleanString(body.siteLocation, { maxLength: 120 });
      }
      for (const imgField of ['crestUrl', 'faviconUrl']) {
        if (body?.[imgField] !== undefined) {
          if (!isValidHttpOrLocalUrl(body[imgField])) {
            throw createHttpError(400, `${imgField} must be a valid http(s) URL or local path.`);
          }
          allowed[imgField] = cleanString(body[imgField], { maxLength: 400 });
        }
      }
      if (body?.fontFamily !== undefined) {
        const font = cleanString(body.fontFamily, { maxLength: 60 });
        if (!ALLOWED_FONTS.has(font)) {
          throw createHttpError(
            400,
            `Unsupported font family. Allowed: ${[...ALLOWED_FONTS].join(', ')}.`,
          );
        }
        allowed.fontFamily = font;
      }
      for (const colorField of ['brandOrange', 'lightPrimary', 'darkPrimary']) {
        if (body?.[colorField] !== undefined) {
          if (!isValidHexColor(body[colorField])) {
            throw createHttpError(400, `${colorField} must be a 6-digit hex color (e.g. #F96822).`);
          }
          allowed[colorField] = body[colorField];
        }
      }
      if (body?.defaultTheme !== undefined) {
        if (!['light', 'dark'].includes(body.defaultTheme)) {
          throw createHttpError(400, 'defaultTheme must be light or dark.');
        }
        allowed.defaultTheme = body.defaultTheme;
      }
      if (body?.sectionVisibility !== undefined) {
        if (
          !body.sectionVisibility ||
          typeof body.sectionVisibility !== 'object' ||
          Array.isArray(body.sectionVisibility)
        ) {
          throw createHttpError(400, 'sectionVisibility must be an object.');
        }
        const cleanVis = {};
        for (const [k, v] of Object.entries(body.sectionVisibility)) {
          if (typeof v === 'boolean') cleanVis[k] = v;
        }
        allowed.sectionVisibility = cleanVis;
      }

      const updated = await store.updateSettings(allowed);
      await auditService.record({
        req,
        actor,
        action: 'look.edit',
        resourceType: 'settings',
        resourceId: 'site-settings',
        summary: 'Updated site look, theme, fonts, or section visibility',
        before: updated.before,
        after: updated.after,
      });
      return updated.after;
    },

    async updateSystem({ body, actor, req }) {
      const bounds = {
        announcementsPreviewCount: [1, 50],
        faqsPreviewCount: [1, 50],
        maxUploadMb: [1, 25],
        auditRetentionDays: [30, 3650],
      };
      const allowed = {};
      for (const [field, [min, max]] of Object.entries(bounds)) {
        if (body?.[field] !== undefined) {
          const n = Number(body[field]);
          if (!Number.isInteger(n) || n < min || n > max) {
            throw createHttpError(400, `${field} must be an integer between ${min} and ${max}.`);
          }
          allowed[field] = n;
        }
      }
      const updated = await store.updateSettings(allowed);
      await auditService.record({
        req,
        actor,
        action: 'settings.edit',
        resourceType: 'settings',
        resourceId: 'site-settings',
        summary: 'Updated system limits and retention settings',
        before: updated.before,
        after: updated.after,
      });
      return updated.after;
    },

    async updateNavbar({ body, actor, req }) {
      if (!Array.isArray(body?.navbarItems) || body.navbarItems.length === 0) {
        throw createHttpError(400, 'Non-empty navbarItems array is required.');
      }
      const cleaned = [];
      for (const item of body.navbarItems) {
        const route = cleanString(item?.route, { maxLength: 60 });
        const label = cleanString(item?.label, { maxLength: 60 });
        const location = cleanString(item?.location, { maxLength: 20 });
        if (!route || !label || !['primary', 'more'].includes(location)) {
          throw createHttpError(
            400,
            'Each navbar item requires route, label, and location (primary or more).',
          );
        }
        cleaned.push({ route, label, location });
      }
      const updated = await store.updateSettings({ navbarItems: cleaned });
      await auditService.record({
        req,
        actor,
        action: 'navbar.edit',
        resourceType: 'settings',
        resourceId: 'site-settings',
        summary: 'Updated navbar labels',
        before: updated.before,
        after: updated.after,
      });
      return updated.after;
    },
  };
}
