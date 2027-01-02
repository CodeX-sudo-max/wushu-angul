import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import {
  canManageUser,
  createHttpError,
  getCombinedRolePermissions,
  hasAnyMissingPermission,
  hasRoleManagementPermission,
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

  async function assertActiveRoleManagerRemains(targetId, nextIsActive, nextPerms) {
    const allUsers = await store.listUsers();
    const activeManagers = allUsers.filter((u) => {
      if (u.id === targetId) {
        return Boolean(nextIsActive) && hasRoleManagementPermission(nextPerms);
      }
      return Boolean(u.isActive) && hasRoleManagementPermission(u.permissions);
    });
    if (activeManagers.length === 0) {
      throw createHttpError(
        400,
        'Cannot complete this change: at least one active user with role management permission must remain.',
      );
    }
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
      if (!canManageUser(actor, existing)) {
        throw createHttpError(
          403,
          targetProtected && actor.id !== existing.id
            ? 'Forbidden: the Platform Admin account is protected and cannot be modified by another user.'
            : 'Forbidden: cannot modify an account that holds permissions you do not possess.',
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
        if (id === actor.id && body.isActive !== existing.isActive) {
          throw createHttpError(400, 'You cannot disable your own active account.');
        }
        patch.isActive = body.isActive;
      }

      const hasRoleIds = body?.roleIds !== undefined;
      const hasRoleId = body?.roleId !== undefined;
      let nextPerms = existing.permissions;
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
        const prevSet = new Set(existing.roleIds || []);
        const roleChanged =
          roleIds.length !== prevSet.size || roleIds.some((rid) => !prevSet.has(rid));
        if (id === actor.id && roleChanged) {
          throw createHttpError(400, 'You cannot change your own role assignment.');
        }
        if (targetProtected && !roleIds.includes('role-platform-admin')) {
          throw createHttpError(
            403,
            'Forbidden: Platform Admin role cannot be removed from the Platform Admin account.',
          );
        }
        const resolvedRoles = await resolveValidRoles(roleIds);
        nextPerms = getCombinedRolePermissions(resolvedRoles);
        if (hasAnyMissingPermission(actor.permissions, nextPerms)) {
          throw createHttpError(
            403,
            'Forbidden: cannot assign roles containing permissions you do not hold.',
          );
        }
        patch.roleIds = roleIds;
      }

      const nextIsActive = patch.isActive !== undefined ? patch.isActive : existing.isActive;
      if (hasRoleManagementPermission(existing.permissions)) {
        await assertActiveRoleManagerRemains(id, nextIsActive, nextPerms);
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
        throw createHttpError(
          403,
          'Forbidden: the Platform Admin account is protected and cannot be disabled.',
        );
      }
      if (id === actor.id) {
        throw createHttpError(400, 'You cannot disable your own active account.');
      }
      if (!canManageUser(actor, existing)) {
        throw createHttpError(
          403,
          'Forbidden: cannot modify an account that holds permissions you do not possess.',
        );
      }

      const nextActive = typeof isActive === 'boolean' ? isActive : !existing.isActive;
      if (!nextActive && hasRoleManagementPermission(existing.permissions)) {
        await assertActiveRoleManagerRemains(id, false, existing.permissions);
      }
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
        throw createHttpError(
          403,
          'Forbidden: the Platform Admin account is protected and cannot be deleted.',
        );
      }
      if (id === actor.id) {
        throw createHttpError(400, 'You cannot delete your own active account.');
      }
      if (!canManageUser(actor, existing)) {
        throw createHttpError(
          403,
          'Forbidden: cannot delete an account holding permissions you do not possess.',
        );
      }
      if (existing.isActive && hasRoleManagementPermission(existing.permissions)) {
        await assertActiveRoleManagerRemains(id, false, []);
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
      if (!canManageUser(actor, existing)) {
        throw createHttpError(
          403,
          isProtectedPlatformAdminUser(existing) && actor.id !== existing.id
            ? 'Forbidden: only the Platform Admin can recover their own account.'
            : 'Forbidden: cannot initiate password reset for an account with higher permissions.',
        );
      }

      const temporaryPassword = `Tmp#${crypto.randomBytes(6).toString('base64url')}A9!`;
      const passwordHash = await bcrypt.hash(temporaryPassword, 10);
      const passwordChangedAt = new Date().toISOString();

      await store.updateUser(id, {
        passwordHash,
        mustChangePassword: true,
        passwordChangedAt,
        failedLoginCount: 0,
        lockUntil: '',
        resetTokenHash: '',
        resetTokenExpiresAt: '',
      });
      await sessionManager.invalidateUserSessions(id);

      await sendEmail({
        to: existing.email,
        subject: 'Temporary password issued — Angul Wushu Association',
        text: `An administrator reset your password for ${existing.email}. Sign in with this temporary password and change it immediately.`,
      });

      await auditService.record({
        req,
        actor,
        action: 'users.password_reset',
        resourceType: 'user',
        resourceId: id,
        summary: `Issued temporary password for ${existing.email}`,
      });
      return {
        temporaryPassword,
        message: `Temporary password issued for ${existing.email}. Existing sessions have been signed out.`,
      };
    },
  };
}
