/**
 * Granular permission enforcement middleware (SOP Core Principle 4 & Phase 5c).
 * Always checks a permission key, never a role name.
 */
export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  return next();
}

export function requirePermission(permissionKey) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const perms = Array.isArray(req.user.permissions) ? req.user.permissions : [];
    if (!perms.includes(permissionKey)) {
      return res.status(403).json({
        error: `Forbidden: missing required permission (${permissionKey}).`,
      });
    }
    return next();
  };
}

export function requireAnyPermission(permissionKeys) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const perms = Array.isArray(req.user.permissions) ? req.user.permissions : [];
    const allowed = permissionKeys.some((key) => perms.includes(key));
    if (!allowed) {
      return res.status(403).json({ error: 'Forbidden: insufficient permissions.' });
    }
    return next();
  };
}
