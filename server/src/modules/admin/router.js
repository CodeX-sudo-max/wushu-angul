import express from 'express';
import bcrypt from 'bcryptjs';
import { ALL_PERMISSIONS, PERMISSION_CATALOG } from '../../config/permissions.js';
import { requireAnyPermission, requirePermission } from '../../middleware/permissions.js';
import {
  cleanString,
  isValidEmail,
  isValidHexColor,
  isValidHttpOrLocalUrl,
} from '../../middleware/validate.js';
import { uploadFile } from '../../services/storageService.js';

export const UPLOAD_PERMISSIONS = [
  'gallery.create',
  'gallery.edit',
  'media.create',
  'media.edit',
  'announcements.create',
  'announcements.edit',
  'events.create',
  'events.edit',
  'spotlight.edit',
  'dojos.create',
  'dojos.edit',
  'coaches.create',
  'coaches.edit',
  'members.create',
  'members.edit',
  'affiliations.create',
  'affiliations.edit',
  'about.edit',
  'home.edit',
  'look.edit',
];

export function createAdminRouter({ store, sessionManager, auditService, uploadRateLimiter }) {
  const router = express.Router();

  // --- Visitor Messages & Newsletter ---
  router.get('/messages', requirePermission('messages.view'), async (req, res, next) => {
    try {
      const items = await store.listCollection('messages');
      res.json({ items });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/messages/:id', requirePermission('messages.view'), async (req, res, next) => {
    try {
      const status = cleanString(req.body?.status, { maxLength: 30 });
      if (!['new', 'reviewed', 'resolved'].includes(status)) {
        return res.status(400).json({ error: 'Status must be new, reviewed, or resolved.' });
      }
      const updated = await store.updateCollectionItem('messages', req.params.id, { status });
      if (!updated) return res.status(404).json({ error: 'Message not found.' });
      await auditService.record({
        req,
        actor: req.user,
        action: 'messages.status',
        resourceType: 'message',
        resourceId: req.params.id,
        summary: `Marked enquiry as ${status}`,
        before: updated.before,
        after: updated.after,
      });
      return res.json({ item: updated.after });
    } catch (error) {
      return next(error);
    }
  });

  router.delete('/messages/:id', requirePermission('messages.delete'), async (req, res, next) => {
    try {
      const removed = await store.deleteCollectionItem('messages', req.params.id);
      if (!removed) return res.status(404).json({ error: 'Message not found.' });
      await auditService.record({
        req,
        actor: req.user,
        action: 'messages.delete',
        resourceType: 'message',
        resourceId: req.params.id,
        summary: `Deleted visitor message from ${removed.fullName || removed.id}`,
        before: removed,
      });
      return res.json({ ok: true });
    } catch (error) {
      return next(error);
    }
  });

  router.get('/newsletter', requirePermission('messages.view'), async (req, res, next) => {
    try {
      const items = await store.listCollection('newsletterSubscribers');
      res.json({ items });
    } catch (error) {
      next(error);
    }
  });

  // --- Staff / User Management ---
  router.get('/users', requirePermission('users.manage'), async (req, res, next) => {
    try {
      const users = await store.listUsers();
      res.json({ users });
    } catch (error) {
      next(error);
    }
  });

  router.post('/users', requirePermission('users.manage'), async (req, res, next) => {
    try {
      const name = cleanString(req.body?.name, { maxLength: 120 });
      const email = cleanString(req.body?.email, { maxLength: 160 }).toLowerCase();
      const roleId = cleanString(req.body?.roleId, { maxLength: 80 });
      const password = String(req.body?.password || '');

      if (!name || !isValidEmail(email) || !roleId || password.length < 8) {
        return res.status(400).json({
          error: 'Name, valid email, role, and password (8+ chars) are required.',
        });
      }

      const role = await store.getRoleById(roleId);
      if (!role) {
        return res.status(400).json({ error: 'Selected role does not exist.' });
      }

      const callerPerms = new Set(req.user.permissions || []);
      const missingPerms = role.permissions.filter((p) => !callerPerms.has(p));
      if (missingPerms.length > 0 && !callerPerms.has('roles.manage')) {
        return res.status(403).json({
          error: 'Forbidden: cannot assign a role containing permissions you do not hold.',
        });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await store.createUser({ name, email, roleId, passwordHash });

      await auditService.record({
        req,
        actor: req.user,
        action: 'users.create',
        resourceType: 'user',
        resourceId: user.id,
        summary: `Created staff account ${user.email} (${role.name})`,
        after: user,
      });

      return res.status(201).json({ user });
    } catch (error) {
      return next(error);
    }
  });

  router.patch('/users/:id', requirePermission('users.manage'), async (req, res, next) => {
    try {
      const existing = await store.findUserById(req.params.id);
      if (!existing) return res.status(404).json({ error: 'User not found.' });

      const patch = {};
      if (req.body?.name !== undefined) {
        const cleanedName = cleanString(req.body.name, { maxLength: 120 });
        if (!cleanedName) {
          return res.status(400).json({ error: 'Name cannot be empty.' });
        }
        patch.name = cleanedName;
      }
      if (typeof req.body?.isActive === 'boolean') {
        patch.isActive = req.body.isActive;
      }
      if (req.body?.roleId !== undefined) {
        const role = await store.getRoleById(req.body.roleId);
        if (!role) return res.status(400).json({ error: 'Selected role does not exist.' });
        const callerPerms = new Set(req.user.permissions || []);
        const hasExtra = role.permissions.some((p) => !callerPerms.has(p));
        if (hasExtra && !callerPerms.has('roles.manage')) {
          return res.status(403).json({
            error: 'Forbidden: cannot assign a role containing permissions you do not hold.',
          });
        }
        patch.roleId = role.id;
      }

      const updated = await store.updateUser(req.params.id, patch);
      if (patch.isActive === false) {
        await sessionManager.invalidateUserSessions(req.params.id);
      }

      await auditService.record({
        req,
        actor: req.user,
        action: 'users.update',
        resourceType: 'user',
        resourceId: req.params.id,
        summary: `Updated user ${existing.email}`,
        before: updated.before,
        after: updated.after,
      });

      return res.json({ user: updated.after });
    } catch (error) {
      return next(error);
    }
  });

  // --- Roles & Permissions Management ---
  router.get(
    '/permissions',
    requireAnyPermission(['roles.manage', 'users.manage']),
    (req, res) => {
      res.json({ permissions: PERMISSION_CATALOG });
    },
  );

  router.get(
    '/roles',
    requireAnyPermission(['roles.manage', 'users.manage']),
    async (req, res, next) => {
      try {
        const roles = await store.listRoles();
        res.json({ roles });
      } catch (error) {
        next(error);
      }
    },
  );

  router.post('/roles', requirePermission('roles.manage'), async (req, res, next) => {
    try {
      const name = cleanString(req.body?.name, { maxLength: 80 });
      const description = cleanString(req.body?.description, { maxLength: 300 });
      const requestedPerms = Array.isArray(req.body?.permissions) ? req.body.permissions : [];
      const validSet = new Set(ALL_PERMISSIONS);
      const permissions = requestedPerms.filter((p) => validSet.has(p));

      if (!name) {
        return res.status(400).json({ error: 'Role name is required.' });
      }

      const role = await store.createRole({ name, description, permissions });
      await auditService.record({
        req,
        actor: req.user,
        action: 'roles.create',
        resourceType: 'role',
        resourceId: role.id,
        summary: `Created role ${role.name} with ${role.permissions.length} permissions`,
        after: role,
      });

      return res.status(201).json({ role });
    } catch (error) {
      return next(error);
    }
  });

  router.put('/roles/:id', requirePermission('roles.manage'), async (req, res, next) => {
    try {
      const existing = await store.getRoleById(req.params.id);
      if (!existing) return res.status(404).json({ error: 'Role not found.' });

      let nextName = existing.name;
      if (req.body?.name !== undefined) {
        nextName = cleanString(req.body.name, { maxLength: 80 });
        if (!nextName) {
          return res.status(400).json({ error: 'Role name cannot be empty.' });
        }
        const allRoles = await store.listRoles();
        if (allRoles.some((r) => r.id !== req.params.id && r.name.toLowerCase() === nextName.toLowerCase())) {
          return res.status(409).json({ error: 'Another role with this name already exists.' });
        }
      }

      const validSet = new Set(ALL_PERMISSIONS);
      const permissions = Array.isArray(req.body?.permissions)
        ? req.body.permissions.filter((p) => validSet.has(p))
        : existing.permissions;

      // Prevent locking out roles.manage across all roles
      if (existing.permissions.includes('roles.manage') && !permissions.includes('roles.manage')) {
        const allRoles = await store.listRoles();
        const othersWithManage = allRoles.filter(
          (r) => r.id !== req.params.id && r.permissions.includes('roles.manage'),
        );
        if (othersWithManage.length === 0) {
          return res.status(400).json({
            error: 'At least one role must retain roles.manage permission.',
          });
        }
      }

      const updated = await store.updateRole(req.params.id, {
        name: nextName,
        description:
          req.body?.description !== undefined
            ? cleanString(req.body.description, { maxLength: 300 })
            : existing.description,
        permissions,
      });

      await auditService.record({
        req,
        actor: req.user,
        action: 'roles.update',
        resourceType: 'role',
        resourceId: req.params.id,
        summary: `Updated permissions for role ${updated.after.name}`,
        before: updated.before,
        after: updated.after,
      });

      return res.json({ role: updated.after });
    } catch (error) {
      return next(error);
    }
  });

  // --- Platform Settings, Look & Navbar ---
  router.get(
    '/settings',
    requireAnyPermission(['look.edit', 'settings.edit', 'navbar.edit']),
    async (req, res, next) => {
      try {
        const settings = await store.getSettings();
        res.json({ settings });
      } catch (error) {
        next(error);
      }
    },
  );

  router.put('/settings/look', requirePermission('look.edit'), async (req, res, next) => {
    try {
      const allowed = {};
      if (req.body?.siteName !== undefined) {
        const name = cleanString(req.body.siteName, { maxLength: 100 });
        if (!name) return res.status(400).json({ error: 'siteName cannot be empty.' });
        allowed.siteName = name;
      }
      if (req.body?.siteLocation !== undefined) {
        allowed.siteLocation = cleanString(req.body.siteLocation, { maxLength: 120 });
      }
      if (req.body?.crestUrl !== undefined) {
        if (!isValidHttpOrLocalUrl(req.body.crestUrl)) {
          return res.status(400).json({ error: 'crestUrl must be a valid http(s) URL or local path.' });
        }
        allowed.crestUrl = cleanString(req.body.crestUrl, { maxLength: 400 });
      }
      for (const colorField of ['brandOrange', 'lightPrimary', 'darkPrimary']) {
        if (req.body?.[colorField] !== undefined) {
          if (!isValidHexColor(req.body[colorField])) {
            return res.status(400).json({ error: `${colorField} must be a 6-digit hex color (e.g. #F96822).` });
          }
          allowed[colorField] = req.body[colorField];
        }
      }
      if (req.body?.defaultTheme !== undefined) {
        if (!['light', 'dark'].includes(req.body.defaultTheme)) {
          return res.status(400).json({ error: 'defaultTheme must be light or dark.' });
        }
        allowed.defaultTheme = req.body.defaultTheme;
      }
      if (req.body?.sectionVisibility !== undefined) {
        if (!req.body.sectionVisibility || typeof req.body.sectionVisibility !== 'object' || Array.isArray(req.body.sectionVisibility)) {
          return res.status(400).json({ error: 'sectionVisibility must be an object.' });
        }
        const cleanVis = {};
        for (const [k, v] of Object.entries(req.body.sectionVisibility)) {
          if (typeof v === 'boolean') cleanVis[k] = v;
        }
        allowed.sectionVisibility = cleanVis;
      }

      const updated = await store.updateSettings(allowed);
      await auditService.record({
        req,
        actor: req.user,
        action: 'look.edit',
        resourceType: 'settings',
        resourceId: 'site-settings',
        summary: 'Updated site look, theme, or section visibility',
        before: updated.before,
        after: updated.after,
      });
      return res.json({ settings: updated.after });
    } catch (error) {
      return next(error);
    }
  });

  router.put('/settings/system', requirePermission('settings.edit'), async (req, res, next) => {
    try {
      const bounds = {
        announcementsPreviewCount: [1, 50],
        faqsPreviewCount: [1, 50],
        maxUploadMb: [1, 25],
        auditRetentionDays: [30, 3650],
      };
      const allowed = {};
      for (const [field, [min, max]] of Object.entries(bounds)) {
        if (req.body?.[field] !== undefined) {
          const n = Number(req.body[field]);
          if (!Number.isInteger(n) || n < min || n > max) {
            return res.status(400).json({ error: `${field} must be an integer between ${min} and ${max}.` });
          }
          allowed[field] = n;
        }
      }
      const updated = await store.updateSettings(allowed);
      await auditService.record({
        req,
        actor: req.user,
        action: 'settings.edit',
        resourceType: 'settings',
        resourceId: 'site-settings',
        summary: 'Updated system limits and retention settings',
        before: updated.before,
        after: updated.after,
      });
      return res.json({ settings: updated.after });
    } catch (error) {
      return next(error);
    }
  });

  router.put('/settings/navbar', requirePermission('navbar.edit'), async (req, res, next) => {
    try {
      if (!Array.isArray(req.body?.navbarItems) || req.body.navbarItems.length === 0) {
        return res.status(400).json({ error: 'Non-empty navbarItems array is required.' });
      }
      const cleaned = [];
      for (const item of req.body.navbarItems) {
        const route = cleanString(item?.route, { maxLength: 60 });
        const label = cleanString(item?.label, { maxLength: 60 });
        const location = cleanString(item?.location, { maxLength: 20 });
        if (!route || !label || !['primary', 'more'].includes(location)) {
          return res.status(400).json({
            error: 'Each navbar item requires route, label, and location (primary or more).',
          });
        }
        cleaned.push({ route, label, location });
      }
      const updated = await store.updateSettings({ navbarItems: cleaned });
      await auditService.record({
        req,
        actor: req.user,
        action: 'navbar.edit',
        resourceType: 'settings',
        resourceId: 'site-settings',
        summary: 'Updated navbar configuration',
        before: updated.before,
        after: updated.after,
      });
      return res.json({ settings: updated.after });
    } catch (error) {
      return next(error);
    }
  });

  // --- Append-only Audit Log Viewer ---
  router.get('/audit-logs', requirePermission('audit.view'), async (req, res, next) => {
    try {
      const logs = await auditService.query({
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
  });

  // --- Media / Circular Upload via Storage Adapter ---
  router.post(
    '/upload',
    uploadRateLimiter,
    requireAnyPermission(UPLOAD_PERMISSIONS),
    async (req, res, next) => {
      try {
        const fileName = cleanString(req.body?.fileName, { maxLength: 120 });
        const mimeType = cleanString(req.body?.mimeType, { maxLength: 80 });
        const dataBase64 = String(req.body?.dataBase64 || '');

        if (!fileName || !mimeType || !dataBase64) {
          return res.status(400).json({ error: 'fileName, mimeType, and dataBase64 are required.' });
        }

        const settings = await store.getSettings();
        const cleanedB64 = dataBase64.replace(/^data:[^;]+;base64,/, '');
        const buffer = Buffer.from(cleanedB64, 'base64');

        const uploaded = await uploadFile({
          originalName: fileName,
          mimeType,
          buffer,
          maxUploadMb: settings.maxUploadMb || 5,
        });

        await auditService.record({
          req,
          actor: req.user,
          action: 'media.upload',
          resourceType: 'file',
          resourceId: uploaded.fileId,
          summary: `Uploaded ${fileName} (${mimeType})`,
          after: uploaded,
        });

        return res.status(201).json({ file: uploaded });
      } catch (error) {
        return next(error);
      }
    },
  );

  return router;
}
