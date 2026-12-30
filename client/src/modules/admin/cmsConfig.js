export function hasPermission(user, key) {
  return Array.isArray(user?.permissions) && user.permissions.includes(key);
}

export function hasAnyPermission(user, keys) {
  return keys.some((k) => hasPermission(user, k));
}

export function hasAllPermissions(user, keys) {
  return keys.every((k) => hasPermission(user, k));
}

export function getPermittedSingletons(contentSchema, user) {
  return (contentSchema?.singletons || []).filter((s) => hasPermission(user, s.viewPerm));
}

export function getPermittedCollections(contentSchema, user) {
  return (contentSchema?.collections || []).filter((c) =>
    hasPermission(user, `${c.prefix}.view`),
  );
}
