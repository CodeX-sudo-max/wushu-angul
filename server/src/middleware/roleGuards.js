export function getCombinedRolePermissions(roles = []) {
  return [...new Set(roles.flatMap((r) => r.permissions || []))];
}

export function hasAnyMissingPermission(callerPermissions, targetPermissions) {
  const callerSet = new Set(callerPermissions || []);
  return (targetPermissions || []).some((p) => !callerSet.has(p));
}

export function isProtectedPlatformAdminUser(user) {
  if (!user) return false;
  if (user.id === 'user-platform-admin') return true;
  if (user.isPlatformAdmin) return true;
  const roleIds = Array.isArray(user.roleIds) ? user.roleIds : user.roleId ? [user.roleId] : [];
  return roleIds.includes('role-platform-admin');
}

export function createHttpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}
