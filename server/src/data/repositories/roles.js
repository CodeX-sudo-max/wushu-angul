import crypto from 'node:crypto';
import { ALL_PERMISSIONS } from '../../config/permissions.js';
import { normalizeUserRecord } from './users.js';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function migrateLegacyRoles(roles = []) {
  const validSet = new Set(ALL_PERMISSIONS);
  return roles.map((role) => {
    if (role.id === 'role-platform-admin') {
      return { ...role, permissions: [...ALL_PERMISSIONS] };
    }
    const expanded = [];
    for (const perm of role.permissions || []) {
      if (perm === 'users.manage') {
        expanded.push('users.view', 'users.create', 'users.edit', 'users.hide', 'users.delete');
      } else if (perm === 'roles.manage') {
        expanded.push('roles.view', 'roles.create', 'roles.edit', 'roles.delete');
      } else {
        expanded.push(perm);
      }
      if (perm === 'navbar.edit') expanded.push('navbar.view');
      if (perm === 'look.edit') expanded.push('look.view');
      if (perm === 'settings.edit') expanded.push('settings.view');
    }
    return {
      ...role,
      permissions: [...new Set(expanded.filter((p) => validSet.has(p)))],
    };
  });
}

export function createRolesRepository(ctx) {
  return {
    async listRoles() {
      const state = await ctx.getState();
      return clone(state.roles);
    },

    async getRoleById(id) {
      const state = await ctx.getState();
      const role = state.roles.find((r) => r.id === id);
      return role ? clone(role) : null;
    },

    async createRole({ name, description, permissions }) {
      const state = await ctx.getState();
      const trimmed = String(name).trim();
      if (state.roles.some((r) => r.name.toLowerCase() === trimmed.toLowerCase())) {
        const err = new Error('A role with this name already exists.');
        err.status = 409;
        throw err;
      }
      const role = {
        id: `role-${crypto.randomBytes(4).toString('hex')}`,
        name: trimmed,
        description: String(description || '').trim(),
        isSystem: false,
        permissions: [...new Set(permissions || [])],
      };
      state.roles.push(role);
      if (ctx.isDbConnected()) {
        await ctx.models.RoleModel.create(role);
      } else {
        await ctx.persistFile();
      }
      return clone(role);
    },

    async updateRole(id, patch) {
      const state = await ctx.getState();
      const idx = state.roles.findIndex((r) => r.id === id);
      if (idx === -1) return null;
      const before = clone(state.roles[idx]);
      state.roles[idx] = {
        ...state.roles[idx],
        name: patch.name !== undefined ? String(patch.name).trim() : state.roles[idx].name,
        description:
          patch.description !== undefined ? String(patch.description).trim() : state.roles[idx].description,
        permissions: Array.isArray(patch.permissions)
          ? [...new Set(patch.permissions)]
          : state.roles[idx].permissions,
      };
      if (ctx.isDbConnected()) {
        await ctx.models.RoleModel.findOneAndUpdate({ id }, state.roles[idx]);
      } else {
        await ctx.persistFile();
      }
      return { before, after: clone(state.roles[idx]) };
    },

    async deleteRole(id) {
      const state = await ctx.getState();
      const idx = state.roles.findIndex((r) => r.id === id);
      if (idx === -1) return null;
      const [removed] = state.roles.splice(idx, 1);

      let affectedUsers = 0;
      const updatedUserIds = [];
      state.users = state.users.map((u) => {
        const norm = normalizeUserRecord(u);
        if (!norm.roleIds.includes(id)) return norm;
        affectedUsers += 1;
        const nextRoleIds = norm.roleIds.filter((rid) => rid !== id);
        updatedUserIds.push({ id: norm.id, roleIds: nextRoleIds, roleId: nextRoleIds[0] || '' });
        return { ...norm, roleIds: nextRoleIds, roleId: nextRoleIds[0] || '' };
      });

      if (ctx.isDbConnected()) {
        await ctx.models.RoleModel.deleteOne({ id });
        for (const u of updatedUserIds) {
          await ctx.models.UserModel.findOneAndUpdate({ id: u.id }, { roleIds: u.roleIds, roleId: u.roleId });
        }
      } else {
        await ctx.persistFile();
      }
      return { role: clone(removed), affectedUsers };
    },
  };
}
