import {
  ALL_PERMISSIONS,
  PERMISSION_CATALOG,
  PERMISSION_SCREENS,
} from '../../config/permissions.js';
import { createHttpError, hasAnyMissingPermission } from '../../middleware/roleGuards.js';
import { cleanString } from '../../middleware/validate.js';

export function createRolesService({ store, auditService }) {
  return {
    getPermissionsCatalog() {
      return { permissions: PERMISSION_CATALOG, screens: PERMISSION_SCREENS };
    },

    async listRoles() {
      const [roles, users] = await Promise.all([store.listRoles(), store.listUsers()]);
      const counts = {};
      for (const u of users) {
        for (const rid of u.roleIds || []) {
          counts[rid] = (counts[rid] || 0) + 1;
        }
      }
      return roles.map((r) => ({ ...r, userCount: counts[r.id] || 0 }));
    },

    async createRole({ body, actor, req }) {
      const name = cleanString(body?.name, { maxLength: 80 });
      const description = cleanString(body?.description, { maxLength: 300 });
      const requestedPerms = Array.isArray(body?.permissions) ? body.permissions : [];
      const validSet = new Set(ALL_PERMISSIONS);
      const permissions = [...new Set(requestedPerms.filter((p) => validSet.has(p)))];

      if (!name) throw createHttpError(400, 'Role name is required.');
      if (hasAnyMissingPermission(actor.permissions, permissions)) {
        throw createHttpError(
          403,
          'Forbidden: you cannot grant permissions that you do not hold yourself.',
        );
      }

      const role = await store.createRole({ name, description, permissions });
      await auditService.record({
        req,
        actor,
        action: 'roles.create',
        resourceType: 'role',
        resourceId: role.id,
        summary: `Created role ${role.name} with ${role.permissions.length} permissions`,
        after: role,
      });
      return role;
    },

    async updateRole({ id, body, actor, req }) {
      const existing = await store.getRoleById(id);
      if (!existing) throw createHttpError(404, 'Role not found.');
      if (existing.id === 'role-platform-admin') {
        throw createHttpError(
          403,
          'Forbidden: the Platform Admin role always retains all permissions and cannot be altered.',
        );
      }
      if (hasAnyMissingPermission(actor.permissions, existing.permissions)) {
        throw createHttpError(
          403,
          'Forbidden: cannot edit a role holding permissions you do not possess.',
        );
      }

      let nextName = existing.name;
      if (body?.name !== undefined) {
        nextName = cleanString(body.name, { maxLength: 80 });
        if (!nextName) throw createHttpError(400, 'Role name cannot be empty.');
        const allRoles = await store.listRoles();
        if (allRoles.some((r) => r.id !== id && r.name.toLowerCase() === nextName.toLowerCase())) {
          throw createHttpError(409, 'Another role with this name already exists.');
        }
      }

      const validSet = new Set(ALL_PERMISSIONS);
      const permissions = Array.isArray(body?.permissions)
        ? [...new Set(body.permissions.filter((p) => validSet.has(p)))]
        : existing.permissions;

      if (hasAnyMissingPermission(actor.permissions, permissions)) {
        throw createHttpError(
          403,
          'Forbidden: you cannot grant permissions that you do not hold yourself.',
        );
      }

      const updated = await store.updateRole(id, {
        name: nextName,
        description:
          body?.description !== undefined
            ? cleanString(body.description, { maxLength: 300 })
            : existing.description,
        permissions,
      });

      await auditService.record({
        req,
        actor,
        action: 'roles.edit',
        resourceType: 'role',
        resourceId: id,
        summary: `Updated permissions for role ${updated.after.name}`,
        before: updated.before,
        after: updated.after,
      });
      return updated.after;
    },

    async deleteRole({ id, actor, req }) {
      const existing = await store.getRoleById(id);
      if (!existing) throw createHttpError(404, 'Role not found.');
      if (existing.id === 'role-platform-admin') {
        throw createHttpError(403, 'Forbidden: the system Platform Admin role cannot be deleted.');
      }
      if (hasAnyMissingPermission(actor.permissions, existing.permissions)) {
        throw createHttpError(
          403,
          'Forbidden: cannot delete a role holding permissions you do not possess.',
        );
      }

      const result = await store.deleteRole(id);
      await auditService.record({
        req,
        actor,
        action: 'roles.delete',
        resourceType: 'role',
        resourceId: id,
        summary: `Deleted role ${existing.name} (removed from ${result.affectedUsers} user(s))`,
        before: result.role,
      });
      return result.affectedUsers;
    },
  };
}
