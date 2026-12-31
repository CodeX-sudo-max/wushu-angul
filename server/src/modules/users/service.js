import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import {
  createHttpError,
  getCombinedRolePermissions,
  hasAnyMissingPermission,
  isProtectedPlatformAdminUser,
} from '../../middleware/roleGuards.js';
import { cleanString, isValidEmail } from '../../middleware/validate.js';
import { sendEmail } from '../../services/emailService.js';

export function createUsersService({ store, sessionManager, auditService }) {
  async function resolveValidRoles(roleIds) {
    const resolvedRoles = [];
    for (const rid of roleIds) {
      const role = await store.getRoleById(rid);
      if (!role) throw createHttpError(400, `Selected role (${rid}) does not exist.`);
      resolvedRoles.push(role);
    }
    return resolvedRoles;
  }

  return {
    listUsers() {
      return store.listUsers();
    },

    async createUser({ body, actor, req }) {
      const name = cleanString(body?.name, { maxLength: 120 });
      const email = cleanString(body?.email, { maxLength: 160 }).toLowerCase();
      const password = String(body?.password || '');

      const rawRoleIds = Array.isArray(body?.roleIds)
        ? body.roleIds
        : body?.roleId
          ? [body.roleId]
          : [];
      const roleIds = [
        ...new Set(rawRoleIds.map((r) => cleanString(r, { maxLength: 80 })).filter(Boolean)),
      ];

      if (!name || !isValidEmail(email) || roleIds.length === 0 || password.length < 8) {
        throw createHttpError(
          400,
          'Name, valid email, at least one role, and a password (8+ chars) are required.',
        );
      }

      const resolvedRoles = await resolveValidRoles(roleIds);
      const targetPermissions = getCombinedRolePermissions(resolvedRoles);
      if (hasAnyMissingPermission(actor.permissions, targetPermissions)) {
        throw createHttpError(
          403,
          'Forbidden: cannot assign roles containing permissions you do not hold.',
        );
      }
      if (roleIds.includes('role-platform-admin') && !actor.isPlatformAdmin) {
        throw createHttpError(
          403,
          'Forbidden: only the Platform Admin can assign Platform Admin accounts.',
        );
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await store.createUser({ name, email, roleIds, passwordHash });

      await auditService.record({
        req,
        actor,
        action: 'users.create',
        resourceType: 'user',
        resourceId: user.id,
        summary: `Created staff account ${user.email} (${user.roleName})`,
        after: user,
      });
      return user;
    },

    async updateUser({ id, body, actor, req }) {
      const existing = await store.findUserById(id);
      if (!existing) throw createHttpError(404, 'User not found.');

      const targetProtected = isProtectedPlatformAdminUser(existing);
      if (targetProtected && actor.id !== existing.id) {
        throw createHttpError(
          403,
          'Forbidden: the Platform Admin account is protected and cannot be modified by another user.',
        );
      }
      if (hasAnyMissingPermission(actor.permissions, existing.permissions)) {
        throw createHttpError(
          403,
          'Forbidden: cannot modify an account that holds permissions you do not possess.',
        );
      }

      const patch = {};
      if (body?.name !== undefined) {
        const cleanedName = cleanString(body.name, { maxLength: 120 });
        if (!cleanedName) throw createHttpError(400, 'Name cannot be empty.');
        patch.name = cleanedName;
      }

      if (typeof body?.isActive === 'boolean') {
        if (!actor.permissions.includes('users.hide')) {
          throw createHttpError(403, 'Forbidden: missing required permission (users.hide).');
        }
        if (targetProtected && body.isActive === false) {
          throw createHttpError(403, 'Forbidden: the Platform Admin account cannot be disabled.');
        }
        if (id === actor.id && body.isActive === false) {
          throw createHttpError(400, 'You cannot disable your own active account.');
        }
        patch.isActive = body.isActive;
      }

      const hasRoleIds = body?.roleIds !== undefined;
      const hasRoleId = body?.roleId !== undefined;
      if (hasRoleIds || hasRoleId) {
        const rawRoleIds = hasRoleIds
          ? Array.isArray(body.roleIds)
            ? body.roleIds
            : []
          : body.roleId
            ? [body.roleId]
            : [];
        const roleIds = [
          ...new Set(rawRoleIds.map((r) => cleanString(r, { maxLength: 80 })).filter(Boolean)),
        ];
        if (targetProtected && !roleIds.includes('role-platform-admin')) {
          throw createHttpError(
            403,
            'Forbidden: Platform Admin role cannot be removed from the Platform Admin account.',
          );
        }
        const resolvedRoles = await resolveValidRoles(roleIds);
        const nextPerms = getCombinedRolePermissions(resolvedRoles);
        if (hasAnyMissingPermission(actor.permissions, nextPerms)) {
          throw createHttpError(
            403,
            'Forbidden: cannot assign roles containing permissions you do not hold.',
          );
        }
        patch.roleIds = roleIds;
      }

      const updated = await store.updateUser(id, patch);
      if (patch.isActive === false) {
        await sessionManager.invalidateUserSessions(id);
      }

      await auditService.record({
        req,
        actor,
        action: 'users.edit',
        resourceType: 'user',
        resourceId: id,
        summary: `Updated user ${existing.email}`,
        before: updated.before,
        after: updated.after,
      });
      return updated.after;
    },

    async toggleVisibility({ id, isActive, actor, req }) {
      const existing = await store.findUserById(id);
      if (!existing) throw createHttpError(404, 'User not found.');
      if (isProtectedPlatformAdminUser(existing)) {
        throw createHttpError(403, 'Forbidden: the Platform Admin account is protected and cannot be disabled.');
      }
      if (id === actor.id) {
        throw createHttpError(400, 'You cannot disable your own active account.');
      }
      if (hasAnyMissingPermission(actor.permissions, existing.permissions)) {
        throw createHttpError(
          403,
          'Forbidden: cannot modify an account that holds permissions you do not possess.',
        );
      }

      const nextActive = typeof isActive === 'boolean' ? isActive : !existing.isActive;
      const updated = await store.updateUser(id, { isActive: nextActive });
      if (!nextActive) await sessionManager.invalidateUserSessions(id);

      await auditService.record({
        req,
        actor,
        action: 'users.hide',
        resourceType: 'user',
        resourceId: id,
        summary: `${nextActive ? 'Activated' : 'Deactivated'} user ${existing.email}`,
        before: updated.before,
        after: updated.after,
      });
      return updated.after;
    },

    async deleteUser({ id, actor, req }) {
      const existing = await store.findUserById(id);
      if (!existing) throw createHttpError(404, 'User not found.');
      if (isProtectedPlatformAdminUser(existing)) {
        throw createHttpError(403, 'Forbidden: the Platform Admin account is protected and cannot be deleted.');
      }
      if (id === actor.id) {
        throw createHttpError(400, 'You cannot delete your own active account.');
      }
      if (hasAnyMissingPermission(actor.permissions, existing.permissions)) {
        throw createHttpError(
          403,
          'Forbidden: cannot delete an account holding permissions you do not possess.',
        );
      }

      const removed = await store.deleteUser(id);
      await sessionManager.invalidateUserSessions(id);

      await auditService.record({
        req,
        actor,
        action: 'users.delete',
        resourceType: 'user',
        resourceId: id,
        summary: `Deleted staff account ${existing.email}`,
        before: removed,
      });
    },

    async resetPassword({ id, actor, req }) {
      const existing = await store.findUserById(id);
      if (!existing) throw createHttpError(404, 'User not found.');
      if (isProtectedPlatformAdminUser(existing) && actor.id !== existing.id) {
        throw createHttpError(403, 'Forbidden: only the Platform Admin can recover their own account.');
      }
      if (hasAnyMissingPermission(actor.permissions, existing.permissions)) {
        throw createHttpError(
          403,
          'Forbidden: cannot initiate password reset for an account with higher permissions.',
        );
      }

      const rawToken = crypto.randomBytes(32).toString('hex');
      const resetTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const resetTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

      await store.updateUser(id, { resetTokenHash, resetTokenExpiresAt });
      await sendEmail({
        to: existing.email,
        subject: 'Admin-initiated password reset — Angul Wushu Association',
        text: `Your administrator initiated a password reset for your account. Use this one-time token within 30 minutes: ${rawToken}`,
      });

      await auditService.record({
        req,
        actor,
        action: 'users.password_reset',
        resourceType: 'user',
        resourceId: id,
        summary: `Initiated password reset for ${existing.email}`,
      });
      return `Password reset instructions dispatched to ${existing.email}.`;
    },
  };
}
