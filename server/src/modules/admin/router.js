import crypto from 'node:crypto';
import express from 'express';
import {
  ALL_PERMISSIONS,
  PERMISSION_CATALOG,
  PERMISSION_SCREENS,
} from '../../config/permissions.js';
import { requireAnyPermission, requireAuth, requirePermission } from '../../middleware/permissions.js';
import {
  cleanString,
  isValidEmail,
  isValidHexColor,
  isValidHttpOrLocalUrl,
} from '../../middleware/validate.js';
import { sendEmail } from '../../services/emailService.js';
import {
  deleteUploadedAsset,
  getActiveStorageMode,
  uploadFile,
} from '../../services/storageService.js';
import bcrypt from 'bcryptjs';

const ALLOWED_FONTS = new Set([
  'Poppins',
  'Inter',
  'Plus Jakarta Sans',
  'Roboto',
  'Montserrat',
]);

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

function getCombinedRolePermissions(roles = []) {
  return [...new Set(roles.flatMap((r) => r.permissions || []))];
}

function hasAnyMissingPermission(callerPermissions, targetPermissions) {
  const callerSet = new Set(callerPermissions || []);
  return (targetPermissions || []).some((p) => !callerSet.has(p));
}

function isProtectedPlatformAdminUser(user) {
  if (!user) return false;
  if (user.id === 'user-platform-admin') return true;
  if (user.isPlatformAdmin) return true;
  const roleIds = Array.isArray(user.roleIds) ? user.roleIds : user.roleId ? [user.roleId] : [];
  return roleIds.includes('role-platform-admin');
}

export function createAdminRouter({ store, sessionManager, auditService, uploadRateLimiter }) {
  const router = express.Router();

  const COLLECTION_PREFIXES = {
    homeButtons: 'buttons',
    historyMilestones: 'history',
    leadershipMembers: 'members',
    testimonials: 'testimonials',
    affiliations: 'affiliations',
    announcements: 'announcements',
    mediaCoverage: 'media',
    events: 'events',
    galleryAlbums: 'gallery',
    galleryPhotos: 'gallery',
    galleryVideos: 'gallery',
    achievements: 'achievements',
    dojos: 'dojos',
    coaches: 'coaches',
    whyTrainPillars: 'pillars',
    faqs: 'faqs',
    enquiryOptions: 'enquiries',
  };

  router.get('/summary', requireAuth, async (req, res, next) => {
    try {
      const perms = new Set(req.user.permissions || []);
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

      const summary = {
        storageMode: getActiveStorageMode(),
        collections,
      };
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
      return res.json(summary);
    } catch (error) {
      return next(error);
    }
  });

  // --- Visitor Messages & Newsletter (Strict Read-Only + Delete) ---
  router.get('/messages', requirePermission('messages.view'), async (req, res, next) => {
    try {
      const items = await store.listCollection('messages');
      res.json({ items });
    } catch (error) {
      next(error);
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

  router.delete('/newsletter/:id', requirePermission('messages.delete'), async (req, res, next) => {
    try {
      const removed = await store.deleteCollectionItem('newsletterSubscribers', req.params.id);
      if (!removed) return res.status(404).json({ error: 'Subscriber not found.' });
      await auditService.record({
        req,
        actor: req.user,
        action: 'messages.delete',
        resourceType: 'newsletterSubscriber',
        resourceId: req.params.id,
        summary: `Deleted newsletter subscriber ${removed.email || removed.id}`,
        before: removed,
      });
      return res.json({ ok: true });
    } catch (error) {
      return next(error);
    }
  });

  // --- Staff / User Management ---
  router.get('/users', requirePermission('users.view'), async (req, res, next) => {
    try {
      const users = await store.listUsers();
      res.json({ users });
    } catch (error) {
      next(error);
    }
  });

  router.post('/users', requirePermission('users.create'), async (req, res, next) => {
    try {
      const name = cleanString(req.body?.name, { maxLength: 120 });
      const email = cleanString(req.body?.email, { maxLength: 160 }).toLowerCase();
      const password = String(req.body?.password || '');

      const rawRoleIds = Array.isArray(req.body?.roleIds)
        ? req.body.roleIds
        : req.body?.roleId
          ? [req.body.roleId]
          : [];
      const roleIds = [...new Set(rawRoleIds.map((r) => cleanString(r, { maxLength: 80 })).filter(Boolean))];

      if (!name || !isValidEmail(email) || roleIds.length === 0 || password.length < 8) {
        return res.status(400).json({
          error: 'Name, valid email, at least one role, and a password (8+ chars) are required.',
        });
      }

      const resolvedRoles = [];
      for (const rid of roleIds) {
        const role = await store.getRoleById(rid);
        if (!role) {
          return res.status(400).json({ error: `Selected role (${rid}) does not exist.` });
        }
        resolvedRoles.push(role);
      }

      const targetPermissions = getCombinedRolePermissions(resolvedRoles);
      if (hasAnyMissingPermission(req.user.permissions, targetPermissions)) {
        return res.status(403).json({
          error: 'Forbidden: cannot assign roles containing permissions you do not hold.',
        });
      }

      if (roleIds.includes('role-platform-admin') && !req.user.isPlatformAdmin) {
        return res.status(403).json({
          error: 'Forbidden: only the Platform Admin can assign Platform Admin accounts.',
        });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await store.createUser({ name, email, roleIds, passwordHash });

      await auditService.record({
        req,
        actor: req.user,
        action: 'users.create',
        resourceType: 'user',
        resourceId: user.id,
        summary: `Created staff account ${user.email} (${user.roleName})`,
        after: user,
      });

      return res.status(201).json({ user });
    } catch (error) {
      return next(error);
    }
  });

  router.patch('/users/:id', requirePermission('users.edit'), async (req, res, next) => {
    try {
      const existing = await store.findUserById(req.params.id);
      if (!existing) return res.status(404).json({ error: 'User not found.' });

      const targetIsProtectedPlatformAdmin = isProtectedPlatformAdminUser(existing);

      // Protect Platform Admin from modification/downgrade/deactivation by any other user
      if (targetIsProtectedPlatformAdmin && req.user.id !== existing.id) {
        return res.status(403).json({
          error: 'Forbidden: the Platform Admin account is protected and cannot be modified by another user.',
        });
      }

      // Prevent editing users holding permissions the caller does not possess
      if (hasAnyMissingPermission(req.user.permissions, existing.permissions)) {
        return res.status(403).json({
          error: 'Forbidden: cannot modify an account that holds permissions you do not possess.',
        });
      }

      const patch = {};
      if (req.body?.name !== undefined) {
        const cleanedName = cleanString(req.body.name, { maxLength: 120 });
        if (!cleanedName) {
          return res.status(400).json({ error: 'Name cannot be empty.' });
        }
        patch.name = cleanedName;
      }

      if (typeof req.body?.isActive === 'boolean') {
        if (!req.user.permissions.includes('users.hide')) {
          return res.status(403).json({
            error: 'Forbidden: missing required permission (users.hide).',
          });
        }
        if (targetIsProtectedPlatformAdmin && req.body.isActive === false) {
          return res.status(403).json({
            error: 'Forbidden: the Platform Admin account cannot be disabled.',
          });
        }
        if (req.params.id === req.user.id && req.body.isActive === false) {
          return res.status(400).json({ error: 'You cannot disable your own active account.' });
        }
        patch.isActive = req.body.isActive;
      }

      const hasRoleIds = req.body?.roleIds !== undefined;
      const hasRoleId = req.body?.roleId !== undefined;
      if (hasRoleIds || hasRoleId) {
        const rawRoleIds = hasRoleIds
          ? Array.isArray(req.body.roleIds)
            ? req.body.roleIds
            : []
          : req.body.roleId
            ? [req.body.roleId]
            : [];
        const roleIds = [...new Set(rawRoleIds.map((r) => cleanString(r, { maxLength: 80 })).filter(Boolean))];

        if (targetIsProtectedPlatformAdmin && !roleIds.includes('role-platform-admin')) {
          return res.status(403).json({
            error: 'Forbidden: Platform Admin role cannot be removed from the Platform Admin account.',
          });
        }

        const resolvedRoles = [];
        for (const rid of roleIds) {
          const role = await store.getRoleById(rid);
          if (!role) return res.status(400).json({ error: `Selected role (${rid}) does not exist.` });
          resolvedRoles.push(role);
        }

        const nextPerms = getCombinedRolePermissions(resolvedRoles);
        if (hasAnyMissingPermission(req.user.permissions, nextPerms)) {
          return res.status(403).json({
            error: 'Forbidden: cannot assign roles containing permissions you do not hold.',
          });
        }

        patch.roleIds = roleIds;
      }

      const updated = await store.updateUser(req.params.id, patch);
      if (patch.isActive === false) {
        await sessionManager.invalidateUserSessions(req.params.id);
      }

      await auditService.record({
        req,
        actor: req.user,
        action: 'users.edit',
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

  router.patch('/users/:id/visibility', requirePermission('users.hide'), async (req, res, next) => {
    try {
      const existing = await store.findUserById(req.params.id);
      if (!existing) return res.status(404).json({ error: 'User not found.' });

      if (isProtectedPlatformAdminUser(existing)) {
        return res.status(403).json({
          error: 'Forbidden: the Platform Admin account is protected and cannot be disabled.',
        });
      }
      if (req.params.id === req.user.id) {
        return res.status(400).json({ error: 'You cannot disable your own active account.' });
      }
      if (hasAnyMissingPermission(req.user.permissions, existing.permissions)) {
        return res.status(403).json({
          error: 'Forbidden: cannot modify an account that holds permissions you do not possess.',
        });
      }

      const nextActive = typeof req.body?.isActive === 'boolean' ? req.body.isActive : !existing.isActive;
      const updated = await store.updateUser(req.params.id, { isActive: nextActive });
      if (!nextActive) {
        await sessionManager.invalidateUserSessions(req.params.id);
      }

      await auditService.record({
        req,
        actor: req.user,
        action: 'users.hide',
        resourceType: 'user',
        resourceId: req.params.id,
        summary: `${nextActive ? 'Activated' : 'Deactivated'} user ${existing.email}`,
        before: updated.before,
        after: updated.after,
      });

      return res.json({ user: updated.after });
    } catch (error) {
      return next(error);
    }
  });

  router.delete('/users/:id', requirePermission('users.delete'), async (req, res, next) => {
    try {
      const existing = await store.findUserById(req.params.id);
      if (!existing) return res.status(404).json({ error: 'User not found.' });

      if (isProtectedPlatformAdminUser(existing)) {
        return res.status(403).json({
          error: 'Forbidden: the Platform Admin account is protected and cannot be deleted.',
        });
      }
      if (req.params.id === req.user.id) {
        return res.status(400).json({ error: 'You cannot delete your own active account.' });
      }
      if (hasAnyMissingPermission(req.user.permissions, existing.permissions)) {
        return res.status(403).json({
          error: 'Forbidden: cannot delete an account holding permissions you do not possess.',
        });
      }

      const removed = await store.deleteUser(req.params.id);
      await sessionManager.invalidateUserSessions(req.params.id);

      await auditService.record({
        req,
        actor: req.user,
        action: 'users.delete',
        resourceType: 'user',
        resourceId: req.params.id,
        summary: `Deleted staff account ${existing.email}`,
        before: removed,
      });

      return res.json({ ok: true });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/users/:id/reset-password', requirePermission('users.edit'), async (req, res, next) => {
    try {
      const existing = await store.findUserById(req.params.id);
      if (!existing) return res.status(404).json({ error: 'User not found.' });

      if (isProtectedPlatformAdminUser(existing) && req.user.id !== existing.id) {
        return res.status(403).json({
          error: 'Forbidden: only the Platform Admin can recover their own account.',
        });
      }
      if (hasAnyMissingPermission(req.user.permissions, existing.permissions)) {
        return res.status(403).json({
          error: 'Forbidden: cannot initiate password reset for an account with higher permissions.',
        });
      }

      const rawToken = crypto.randomBytes(32).toString('hex');
      const resetTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const resetTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

      await store.updateUser(req.params.id, { resetTokenHash, resetTokenExpiresAt });
      await sendEmail({
        to: existing.email,
        subject: 'Admin-initiated password reset — Angul Wushu Association',
        text: `Your administrator initiated a password reset for your account. Use this one-time token within 30 minutes: ${rawToken}`,
      });

      await auditService.record({
        req,
        actor: req.user,
        action: 'users.password_reset',
        resourceType: 'user',
        resourceId: req.params.id,
        summary: `Initiated password reset for ${existing.email}`,
      });

      return res.json({
        ok: true,
        message: `Password reset instructions dispatched to ${existing.email}.`,
      });
    } catch (error) {
      return next(error);
    }
  });

  // --- Roles & Permissions Management ---
  router.get(
    '/permissions',
    requireAnyPermission(['roles.view', 'roles.create', 'roles.edit', 'users.view']),
    (req, res) => {
      res.json({ permissions: PERMISSION_CATALOG, screens: PERMISSION_SCREENS });
    },
  );

  router.get(
    '/roles',
    requireAnyPermission(['roles.view', 'users.view', 'users.create', 'users.edit']),
    async (req, res, next) => {
      try {
        const [roles, users] = await Promise.all([store.listRoles(), store.listUsers()]);
        const counts = {};
        for (const u of users) {
          for (const rid of u.roleIds || []) {
            counts[rid] = (counts[rid] || 0) + 1;
          }
        }
        const enriched = roles.map((r) => ({ ...r, userCount: counts[r.id] || 0 }));
        res.json({ roles: enriched });
      } catch (error) {
        next(error);
      }
    },
  );

  router.post('/roles', requirePermission('roles.create'), async (req, res, next) => {
    try {
      const name = cleanString(req.body?.name, { maxLength: 80 });
      const description = cleanString(req.body?.description, { maxLength: 300 });
      const requestedPerms = Array.isArray(req.body?.permissions) ? req.body.permissions : [];
      const validSet = new Set(ALL_PERMISSIONS);
      const permissions = [...new Set(requestedPerms.filter((p) => validSet.has(p)))];

      if (!name) {
        return res.status(400).json({ error: 'Role name is required.' });
      }

      if (hasAnyMissingPermission(req.user.permissions, permissions)) {
        return res.status(403).json({
          error: 'Forbidden: you cannot grant permissions that you do not hold yourself.',
        });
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

  router.put('/roles/:id', requirePermission('roles.edit'), async (req, res, next) => {
    try {
      const existing = await store.getRoleById(req.params.id);
      if (!existing) return res.status(404).json({ error: 'Role not found.' });

      if (existing.id === 'role-platform-admin') {
        return res.status(403).json({
          error: 'Forbidden: the Platform Admin role always retains all permissions and cannot be altered.',
        });
      }

      if (hasAnyMissingPermission(req.user.permissions, existing.permissions)) {
        return res.status(403).json({
          error: 'Forbidden: cannot edit a role holding permissions you do not possess.',
        });
      }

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
        ? [...new Set(req.body.permissions.filter((p) => validSet.has(p)))]
        : existing.permissions;

      if (hasAnyMissingPermission(req.user.permissions, permissions)) {
        return res.status(403).json({
          error: 'Forbidden: you cannot grant permissions that you do not hold yourself.',
        });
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
        action: 'roles.edit',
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

  router.delete('/roles/:id', requirePermission('roles.delete'), async (req, res, next) => {
    try {
      const existing = await store.getRoleById(req.params.id);
      if (!existing) return res.status(404).json({ error: 'Role not found.' });

      if (existing.id === 'role-platform-admin') {
        return res.status(403).json({
          error: 'Forbidden: the system Platform Admin role cannot be deleted.',
        });
      }

      if (hasAnyMissingPermission(req.user.permissions, existing.permissions)) {
        return res.status(403).json({
          error: 'Forbidden: cannot delete a role holding permissions you do not possess.',
        });
      }

      const result = await store.deleteRole(req.params.id);
      await auditService.record({
        req,
        actor: req.user,
        action: 'roles.delete',
        resourceType: 'role',
        resourceId: req.params.id,
        summary: `Deleted role ${existing.name} (removed from ${result.affectedUsers} user(s))`,
        before: result.role,
      });

      return res.json({ ok: true, affectedUsers: result.affectedUsers });
    } catch (error) {
      return next(error);
    }
  });

  // --- Platform Settings, Look & Navbar (Platform Admin Only) ---
  router.get(
    '/settings',
    requireAnyPermission(['look.view', 'look.edit', 'settings.view', 'settings.edit', 'navbar.view', 'navbar.edit']),
    async (req, res, next) => {
      try {
        const settings = await store.getSettings();
        res.json({ settings, storageMode: getActiveStorageMode() });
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
      for (const imgField of ['crestUrl', 'faviconUrl']) {
        if (req.body?.[imgField] !== undefined) {
          if (!isValidHttpOrLocalUrl(req.body[imgField])) {
            return res.status(400).json({ error: `${imgField} must be a valid http(s) URL or local path.` });
          }
          allowed[imgField] = cleanString(req.body[imgField], { maxLength: 400 });
        }
      }
      if (req.body?.fontFamily !== undefined) {
        const font = cleanString(req.body.fontFamily, { maxLength: 60 });
        if (!ALLOWED_FONTS.has(font)) {
          return res.status(400).json({ error: `Unsupported font family. Allowed: ${[...ALLOWED_FONTS].join(', ')}.` });
        }
        allowed.fontFamily = font;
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
        summary: 'Updated site look, theme, fonts, or section visibility',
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
        summary: 'Updated navbar labels',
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
        const kind = ['image', 'document', 'any'].includes(req.body?.kind) ? req.body.kind : 'any';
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
          kind,
          maxUploadMb: settings.maxUploadMb || 5,
        });

        await auditService.record({
          req,
          actor: req.user,
          action: 'media.upload',
          resourceType: 'file',
          resourceId: uploaded.fileId,
          summary: `Uploaded ${fileName} (${mimeType}) via ${uploaded.provider}`,
          after: uploaded,
        });

        return res.status(201).json({ file: uploaded });
      } catch (error) {
        return next(error);
      }
    },
  );

  router.delete(
    '/upload',
    requireAnyPermission(UPLOAD_PERMISSIONS),
    async (req, res, next) => {
      try {
        const url = cleanString(req.body?.url, { maxLength: 500 });
        const publicId = cleanString(req.body?.publicId, { maxLength: 200 });
        const resourceType = req.body?.resourceType === 'raw' ? 'raw' : 'image';
        const result = await deleteUploadedAsset({ url, publicId, resourceType });
        await auditService.record({
          req,
          actor: req.user,
          action: 'media.delete_asset',
          resourceType: 'file',
          resourceId: publicId || url,
          summary: `Removed uploaded asset (${result.provider})`,
        });
        return res.json(result);
      } catch (error) {
        return next(error);
      }
    },
  );

  return router;
}
