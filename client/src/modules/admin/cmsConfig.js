export const FIELD_TYPES = [
  'text',
  'textarea',
  'number',
  'boolean',
  'date',
  'upload',
  'select',
  'list',
];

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
  return (contentSchema?.collections || []).filter((c) => hasPermission(user, `${c.prefix}.view`));
}

export function hasRoleManagementPermission(permissions = []) {
  const set = new Set(permissions || []);
  return set.has('roles.edit') || set.has('roles.manage');
}

export function canManageUser(caller, targetUserOrRole) {
  if (!caller || !targetUserOrRole) return false;
  if (targetUserOrRole.isPlatformAdmin && caller.id !== targetUserOrRole.id) {
    return false;
  }
  const callerSet = new Set(caller.permissions || []);
  return !(targetUserOrRole.permissions || []).some((p) => !callerSet.has(p));
}

export function isStringListField(field) {
  return field?.itemType === 'string' || !(field?.itemFields || []).length;
}

export function createEmptyListRow(field) {
  if (isStringListField(field)) return '';
  const blank = {};
  (field.itemFields || []).forEach((sf) => {
    blank[sf.name] = '';
  });
  return blank;
}

export function moveListRow(rows, index, direction) {
  const list = Array.isArray(rows) ? [...rows] : [];
  const target = index + direction;
  if (index < 0 || index >= list.length || target < 0 || target >= list.length) {
    return list;
  }
  const [moved] = list.splice(index, 1);
  list.splice(target, 0, moved);
  return list;
}

export function removeListRow(rows, index) {
  const list = Array.isArray(rows) ? rows : [];
  return list.filter((_, idx) => idx !== index);
}

export function updateListRow(rows, index, nextVal) {
  const list = Array.isArray(rows) ? rows : [];
  return list.map((item, idx) => (idx === index ? nextVal : item));
}
