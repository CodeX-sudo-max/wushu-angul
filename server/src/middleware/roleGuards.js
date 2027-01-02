export function getCombinedRolePermissions(roles = []) {
  return [...new Set(roles.flatMap((r) => r.permissions || []))];
}

export function hasAnyMissingPermission(callerPermissions, targetPermissions) {
  const callerSet = new Set(callerPermissions || []);
  return (targetPermissions || []).some((p) => !callerSet.has(p));
}

export function hasRoleManagementPermission(permissions = []) {
  const set = new Set(permissions || []);
  return set.has('roles.edit') || set.has('roles.manage');
}

export function isProtectedPlatformAdminUser(user) {
  if (!user) return false;
  if (user.id === 'user-platform-admin') return true;
  if (user.isPlatformAdmin) return true;
  const roleIds = Array.isArray(user.roleIds) ? user.roleIds : user.roleId ? [user.roleId] : [];
  return roleIds.includes('role-platform-admin');
}

export function canManageUser(caller, targetUserOrRole) {
  if (!caller || !targetUserOrRole) return false;
  if (isProtectedPlatformAdminUser(targetUserOrRole) && caller.id !== targetUserOrRole.id) {
    return false;
  }
  return !hasAnyMissingPermission(caller.permissions, targetUserOrRole.permissions);
}

export function createHttpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}
