import crypto from 'node:crypto';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function normalizeUserRecord(user) {
  if (!user) return user;
  const rawRoleIds =
    Array.isArray(user.roleIds) && user.roleIds.length > 0
      ? user.roleIds
      : user.roleId
        ? [user.roleId]
        : [];
  const roleIds = [...new Set(rawRoleIds.filter(Boolean))];
  return {
    ...user,
    roleIds,
    roleId: roleIds[0] || '',
  };
}

export function sanitizeUser(roles, user) {
  if (!user) return null;
  const normalized = normalizeUserRecord(user);
  const assignedRoles = normalized.roleIds
    .map((rid) => roles.find((r) => r.id === rid))
    .filter(Boolean);
  const combinedPermissions = [...new Set(assignedRoles.flatMap((role) => role.permissions || []))];
  return {
    id: normalized.id,
    name: normalized.name,
    email: normalized.email,
    roleId: assignedRoles[0]?.id || '',
    roleIds: assignedRoles.map((r) => r.id),
    roles: assignedRoles.map((r) => ({ id: r.id, name: r.name })),
    roleName: assignedRoles.length > 0 ? assignedRoles.map((r) => r.name).join(', ') : 'Unassigned',
    isPlatformAdmin:
      normalized.id === 'user-platform-admin' ||
      assignedRoles.some((r) => r.id === 'role-platform-admin'),
    permissions: combinedPermissions,
    isActive: Boolean(normalized.isActive),
    mustChangePassword: Boolean(normalized.mustChangePassword),
    passwordChangedAt: normalized.passwordChangedAt || '',
  };
}

export function createUsersRepository(ctx) {
  return {
    async findUserByEmail(email) {
      const state = await ctx.getState();
      const normalized = String(email || '')
        .trim()
        .toLowerCase();
      const user = state.users.find((u) => u.email.toLowerCase() === normalized);
      return user ? clone(user) : null;
    },

    async findUserById(id) {
      const state = await ctx.getState();
      const user = state.users.find((u) => u.id === id);
      return user ? sanitizeUser(state.roles, user) : null;
    },

    async findRawUserById(id) {
      const state = await ctx.getState();
      const user = state.users.find((u) => u.id === id);
      return user ? clone(normalizeUserRecord(user)) : null;
    },

    async findUserByResetTokenHash(tokenHash) {
      const state = await ctx.getState();
      const nowIso = new Date().toISOString();
      const user = state.users.find(
        (u) =>
          u.resetTokenHash &&
          u.resetTokenHash === tokenHash &&
          u.resetTokenExpiresAt &&
          u.resetTokenExpiresAt > nowIso,
      );
      return user ? clone(normalizeUserRecord(user)) : null;
    },

    async getUserWithPermissions(id) {
      const state = await ctx.getState();
      const user = state.users.find((u) => u.id === id);
      if (!user) return null;
      return sanitizeUser(state.roles, user);
    },

    async listUsers() {
      const state = await ctx.getState();
      return state.users.map((u) => sanitizeUser(state.roles, u));
    },

    async createUser({ name, email, roleId, roleIds, passwordHash }) {
      const state = await ctx.getState();
      const normalized = String(email).trim().toLowerCase();
      if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
        const err = new Error('A user with this email already exists.');
        err.status = 409;
        throw err;
      }
      const nextRoleIds =
        Array.isArray(roleIds) && roleIds.length > 0
          ? [...new Set(roleIds.filter(Boolean))]
          : roleId
            ? [roleId]
            : [];
      const user = {
        id: `user-${crypto.randomBytes(4).toString('hex')}`,
        name: String(name).trim(),
        email: normalized,
        roleId: nextRoleIds[0] || '',
        roleIds: nextRoleIds,
        passwordHash,
        isActive: true,
        mustChangePassword: false,
        passwordChangedAt: new Date(0).toISOString(),
        failedLoginCount: 0,
        lockUntil: '',
        resetTokenHash: '',
        resetTokenExpiresAt: '',
      };
      await ctx.persistChange(
        () => {
          state.users.push(user);
        },
        () => ctx.models.UserModel.create(user),
        () => {
          const i = state.users.indexOf(user);
          if (i !== -1) state.users.splice(i, 1);
        },
      );
      return sanitizeUser(state.roles, user);
    },

    async updateUser(id, patch) {
      const state = await ctx.getState();
      const idx = state.users.findIndex((u) => u.id === id);
      if (idx === -1) return null;
      const beforeRaw = clone(state.users[idx]);
      const before = sanitizeUser(state.roles, state.users[idx]);
      const nextPatch = { ...patch };
      if (Array.isArray(patch?.roleIds)) {
        nextPatch.roleIds = [...new Set(patch.roleIds.filter(Boolean))];
        nextPatch.roleId = nextPatch.roleIds[0] || '';
      } else if (patch?.roleId !== undefined) {
        nextPatch.roleIds = patch.roleId ? [patch.roleId] : [];
      }
      const nextUser = normalizeUserRecord({
        ...state.users[idx],
        ...nextPatch,
        id,
      });
      await ctx.persistChange(
        () => {
          state.users[idx] = nextUser;
        },
        () => ctx.models.UserModel.findOneAndUpdate({ id }, nextUser),
        () => {
          state.users[idx] = beforeRaw;
        },
      );
      return { before, after: sanitizeUser(state.roles, state.users[idx]) };
    },

    async deleteUser(id) {
      const state = await ctx.getState();
      const idx = state.users.findIndex((u) => u.id === id);
      if (idx === -1) return null;
      const beforeRaw = clone(state.users[idx]);
      const removed = sanitizeUser(state.roles, state.users[idx]);
      await ctx.persistChange(
        () => {
          state.users.splice(idx, 1);
        },
        () => ctx.models.UserModel.deleteOne({ id }),
        () => {
          state.users.splice(idx, 0, beforeRaw);
        },
      );
      return removed;
    },
  };
}
