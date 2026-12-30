import { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api } from '../../services/api.js';
import ConfirmDialog from './ConfirmDialog.jsx';
import { hasPermission } from './cmsConfig.js';

const MATRIX_ACTIONS = ['view', 'create', 'edit', 'hide', 'delete'];
const MATRIX_LABELS = {
  view: 'View',
  create: 'Create',
  edit: 'Edit',
  hide: 'Hide / Show',
  delete: 'Delete',
};

const PAGE_SIZE = 10;

function hasStrongPassword(pw) {
  return (
    pw.length >= 8 &&
    pw.length <= 128 &&
    /[A-Z]/.test(pw) &&
    /[a-z]/.test(pw) &&
    /\d/.test(pw) &&
    /[^A-Za-z0-9]/.test(pw)
  );
}

export function UsersPanel({ user, onRefreshUser }) {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [selectedRoleIds, setSelectedRoleIds] = useState([]);
  const [password, setPassword] = useState('');

  const [editingUser, setEditingUser] = useState(null);
  const [editName, setEditName] = useState('');
  const [editRoleIds, setEditRoleIds] = useState([]);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const canCreate = hasPermission(user, 'users.create');
  const canEdit = hasPermission(user, 'users.edit');
  const canHide = hasPermission(user, 'users.hide');
  const canDelete = hasPermission(user, 'users.delete');

  const callerPerms = useMemo(() => new Set(user?.permissions || []), [user]);

  const canManageRole = useCallback(
    (role) => {
      if (!role) return false;
      if (role.id === 'role-platform-admin' && !user?.isPlatformAdmin) return false;
      return (role.permissions || []).every((p) => callerPerms.has(p));
    },
    [callerPerms, user?.isPlatformAdmin],
  );

  const assignableRoles = useMemo(
    () => roles.filter((r) => canManageRole(r)),
    [roles, canManageRole],
  );

  const load = useCallback(async () => {
    try {
      const [uRes, rRes] = await Promise.all([api.listUsers(), api.listRoles()]);
      setUsers(uRes.users || []);
      setRoles(rRes.roles || []);
    } catch (err) {
      setErrorMsg(err.message);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([api.listUsers(), api.listRoles()])
      .then(([uRes, rRes]) => {
        if (!active) return;
        setUsers(uRes.users || []);
        setRoles(rRes.roles || []);
      })
      .catch((err) => {
        if (active) setErrorMsg(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter === 'active' && !u.isActive) return false;
      if (statusFilter === 'disabled' && u.isActive) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.roleName || '').toLowerCase().includes(q)
      );
    });
  }, [users, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedUsers = filteredUsers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function toggleRoleSelection(list, setter, roleId) {
    setter(list.includes(roleId) ? list.filter((id) => id !== roleId) : [...list, roleId]);
  }

  async function handleCreate(e) {
    e.preventDefault();
    setStatus('');
    setErrorMsg('');

    if (selectedRoleIds.length === 0) {
      setErrorMsg('Assign at least one role to the new account.');
      return;
    }
    if (!hasStrongPassword(password)) {
      setErrorMsg('Password must be 8+ chars with uppercase, lowercase, number, and special symbol.');
      return;
    }

    try {
      await api.createUser({ name, email, roleIds: selectedRoleIds, password });
      setName('');
      setEmail('');
      setPassword('');
      setSelectedRoleIds([]);
      setStatus('Account created successfully.');
      await load();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editingUser) return;
    setStatus('');
    setErrorMsg('');
    if (!editName.trim()) {
      setErrorMsg('Name cannot be empty.');
      return;
    }
    if (editRoleIds.length === 0) {
      setErrorMsg('Select at least one role.');
      return;
    }
    try {
      await api.updateUser(editingUser.id, { name: editName.trim(), roleIds: editRoleIds });
      setEditingUser(null);
      setStatus(`Updated ${editingUser.email}.`);
      await load();
      if (editingUser.id === user.id && onRefreshUser) {
        await onRefreshUser();
      }
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleToggleActive(target) {
    setStatus('');
    setErrorMsg('');
    try {
      await api.toggleUserVisibility(target.id, !target.isActive);
      setStatus(`${target.email} is now ${!target.isActive ? 'Active' : 'Disabled'}.`);
      await load();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleResetPassword(target) {
    setStatus('');
    setErrorMsg('');
    try {
      const res = await api.resetUserPassword(target.id);
      setStatus(res.message || `Password recovery sent for ${target.email}.`);
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function confirmDeleteUser() {
    if (!deleteTarget) return;
    setConfirmBusy(true);
    setStatus('');
    setErrorMsg('');
    try {
      await api.deleteUser(deleteTarget.id);
      setDeleteTarget(null);
      setStatus(`Removed account ${deleteTarget.email}.`);
      await load();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setConfirmBusy(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {status && <div className="admin-banner admin-banner--success" role="status">{status}</div>}
      {errorMsg && <div className="admin-banner admin-banner--error" role="alert">{errorMsg}</div>}

      {canCreate && (
        <form onSubmit={handleCreate} className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <h2 className="t-headline-md" style={{ textTransform: 'uppercase', margin: 0 }}>
              Create Staff / Admin Account
            </h2>
            <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
              Assign one or more roles. You may only assign roles whose permissions you possess.
            </p>
          </div>
          <div className="grid-2" style={{ gap: 12 }}>
            <div>
              <label className="field-label">Full Name</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="field-input" />
            </div>
            <div>
              <label className="field-label">Email Address</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="field-input" />
            </div>
            <div>
              <label className="field-label">Initial Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8+ chars, upper, lower, number, symbol"
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Assigned Roles (Multi-select)</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 4 }}>
                {assignableRoles.map((r) => (
                  <label key={r.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={selectedRoleIds.includes(r.id)}
                      onChange={() => toggleRoleSelection(selectedRoleIds, setSelectedRoleIds, r.id)}
                    />
                    <span>{r.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div>
            <button type="submit" className="btn btn--primary btn--sm">
              <Icon name="add" size={16} />
              <span>Create Account</span>
            </button>
          </div>
        </form>
      )}

      {editingUser && (
        <form
          onSubmit={handleSaveEdit}
          className="surface-card"
          style={{ border: '1px solid var(--brand-orange)', display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 className="t-title-lg" style={{ margin: 0 }}>
              Edit Account: {editingUser.email}
            </h3>
            <button type="button" className="btn btn--icon" onClick={() => setEditingUser(null)}>
              <Icon name="close" size={18} />
            </button>
          </div>

          <div className="grid-2" style={{ gap: 12 }}>
            <div>
              <label className="field-label">Full Name</label>
              <input
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Assigned Roles</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 6 }}>
                {assignableRoles.map((r) => {
                  const locked = editingUser.isPlatformAdmin && r.id === 'role-platform-admin';
                  return (
                    <label key={r.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: locked ? 'not-allowed' : 'pointer' }}>
                      <input
                        type="checkbox"
                        disabled={locked}
                        checked={editRoleIds.includes(r.id)}
                        onChange={() => toggleRoleSelection(editRoleIds, setEditRoleIds, r.id)}
                      />
                      <span>{r.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn btn--primary btn--xs">Save Changes</button>
            <button type="button" className="btn btn--surface btn--xs" onClick={() => setEditingUser(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <h3 className="t-title-lg" style={{ textTransform: 'uppercase', margin: 0 }}>
            Accounts Directory ({users.length})
          </h3>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, role..."
              className="field-input"
              style={{ width: 220 }}
            />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="field-select"
              style={{ width: 150 }}
            >
              <option value="all">All Accounts</option>
              <option value="active">Active Only</option>
              <option value="disabled">Disabled Only</option>
            </select>
          </div>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Assigned Roles</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pagedUsers.map((u) => {
                const targetProtected = u.isPlatformAdmin;
                const isSelf = u.id === user?.id;
                const higherPriv = (u.permissions || []).some((p) => !callerPerms.has(p));
                const canModifyTarget = !(targetProtected && !isSelf) && !higherPriv;

                return (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.name}</strong>
                      {targetProtected && (
                        <div>
                          <span className="pill-badge" style={{ marginTop: 4 }}>Protected Platform Admin</span>
                        </div>
                      )}
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {(u.roles || []).length === 0 ? (
                          <span className="t-label-sm text-muted">Unassigned</span>
                        ) : (
                          u.roles.map((r) => (
                            <span key={r.id} className="pill-badge">{r.name}</span>
                          ))
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="pill-badge">
                        {u.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {canEdit && canModifyTarget && (
                          <button
                            type="button"
                            className="btn btn--surface btn--xs"
                            onClick={() => {
                              setEditingUser(u);
                              setEditName(u.name);
                              setEditRoleIds(u.roleIds || []);
                            }}
                          >
                            <Icon name="edit" size={14} />
                            <span>Edit</span>
                          </button>
                        )}
                        {canHide && !targetProtected && !isSelf && canModifyTarget && (
                          <button
                            type="button"
                            className="btn btn--surface btn--xs"
                            onClick={() => handleToggleActive(u)}
                          >
                            <Icon name={u.isActive ? 'visibility_off' : 'visibility'} size={14} />
                            <span>{u.isActive ? 'Disable' : 'Activate'}</span>
                          </button>
                        )}
                        {canEdit && canModifyTarget && (
                          <button
                            type="button"
                            className="btn btn--surface btn--xs"
                            title="Initiate password recovery"
                            onClick={() => handleResetPassword(u)}
                          >
                            <Icon name="key" size={14} />
                            <span>Reset PW</span>
                          </button>
                        )}
                        {canDelete && !targetProtected && !isSelf && canModifyTarget && (
                          <button
                            type="button"
                            className="btn btn--surface btn--xs"
                            onClick={() => setDeleteTarget(u)}
                          >
                            <Icon name="delete" size={14} />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="t-label-sm text-muted">Page {safePage} of {totalPages}</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn--surface btn--xs" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </button>
              <button type="button" className="btn btn--surface btn--xs" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Staff Account?"
        message={`Permanently delete the account for "${deleteTarget?.name}" (${deleteTarget?.email})? This cannot be undone.`}
        confirmLabel="Delete Account"
        busy={confirmBusy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteUser}
      />
    </div>
  );
}

export function RolesPanel({ user, onRefreshUser }) {
  const [roles, setRoles] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [screens, setScreens] = useState([]);
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formPerms, setFormPerms] = useState(['public.view']);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const canCreate = hasPermission(user, 'roles.create');
  const canEdit = hasPermission(user, 'roles.edit');
  const canDelete = hasPermission(user, 'roles.delete');
  const callerPerms = useMemo(() => new Set(user?.permissions || []), [user]);

  const load = useCallback(async (keepId) => {
    try {
      const [rRes, pRes] = await Promise.all([api.listRoles(), api.listPermissions()]);
      const nextRoles = rRes.roles || [];
      setRoles(nextRoles);
      setCatalog(pRes.permissions || []);
      setScreens(pRes.screens || []);
      const targetId = keepId || selectedRoleId || nextRoles[0]?.id || '';
      const active = nextRoles.find((r) => r.id === targetId) || nextRoles[0] || null;
      if (active) {
        setSelectedRoleId(active.id);
        setFormName(active.name);
        setFormDesc(active.description || '');
        setFormPerms([...(active.permissions || [])]);
      }
    } catch (err) {
      setErrorMsg(err.message);
    }
  }, [selectedRoleId]);

  useEffect(() => {
    let active = true;
    Promise.all([api.listRoles(), api.listPermissions()])
      .then(([rRes, pRes]) => {
        if (!active) return;
        const nextRoles = rRes.roles || [];
        setRoles(nextRoles);
        setCatalog(pRes.permissions || []);
        setScreens(pRes.screens || []);
        const first = nextRoles[0] || null;
        if (first) {
          setSelectedRoleId(first.id);
          setFormName(first.name);
          setFormDesc(first.description || '');
          setFormPerms([...(first.permissions || [])]);
        }
      })
      .catch((err) => {
        if (active) setErrorMsg(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeRole = roles.find((r) => r.id === selectedRoleId) || null;
  const activeRoleLocked =
    !isCreating &&
    activeRole &&
    (activeRole.id === 'role-platform-admin' ||
      (activeRole.permissions || []).some((p) => !callerPerms.has(p)));

  function selectRoleForEdit(role) {
    setIsCreating(false);
    setSelectedRoleId(role.id);
    setFormName(role.name);
    setFormDesc(role.description || '');
    setFormPerms([...(role.permissions || [])]);
    setStatus('');
    setErrorMsg('');
  }

  function startNewRole() {
    setIsCreating(true);
    setFormName('');
    setFormDesc('');
    setFormPerms(['public.view']);
    setStatus('');
    setErrorMsg('');
  }

  function togglePerm(permKey) {
    if (!callerPerms.has(permKey)) return;
    setFormPerms((prev) =>
      prev.includes(permKey) ? prev.filter((p) => p !== permKey) : [...prev, permKey],
    );
  }

  async function handleSaveRole(e) {
    e.preventDefault();
    setStatus('');
    setErrorMsg('');
    if (!formName.trim()) {
      setErrorMsg('Role name is required.');
      return;
    }

    try {
      if (isCreating) {
        const res = await api.createRole({
          name: formName.trim(),
          description: formDesc.trim(),
          permissions: formPerms,
        });
        setIsCreating(false);
        setStatus(`Created custom role "${res.role.name}".`);
        await load(res.role.id);
      } else if (activeRole) {
        await api.updateRole(activeRole.id, {
          name: formName.trim(),
          description: formDesc.trim(),
          permissions: formPerms,
        });
        setStatus(`Saved permissions for "${formName.trim()}".`);
        await load(activeRole.id);
      }
      if (onRefreshUser) await onRefreshUser();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function confirmDeleteRole() {
    if (!deleteTarget) return;
    setConfirmBusy(true);
    setStatus('');
    setErrorMsg('');
    try {
      const res = await api.deleteRole(deleteTarget.id);
      setDeleteTarget(null);
      setStatus(
        `Deleted role "${deleteTarget.name}" (${res.affectedUsers || 0} user(s) updated safely).`,
      );
      await load();
      if (onRefreshUser) await onRefreshUser();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setConfirmBusy(false);
    }
  }

  const extraPerms = catalog.filter((p) => p.group === 'Public');
  const matrixEditable = isCreating ? canCreate : canEdit && !activeRoleLocked;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {status && <div className="admin-banner admin-banner--success" role="status">{status}</div>}
      {errorMsg && <div className="admin-banner admin-banner--error" role="alert">{errorMsg}</div>}

      {/* Roles Listing Table */}
      <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 className="t-headline-md" style={{ textTransform: 'uppercase', margin: 0 }}>
              Roles Directory ({roles.length})
            </h2>
            <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
              Roles are completely dynamic combinations of permissions. Users with multiple roles receive combined access.
            </p>
          </div>
          {canCreate && (
            <button type="button" className="btn btn--primary btn--xs" onClick={startNewRole}>
              <Icon name="add" size={16} />
              <span>Create Custom Role</span>
            </button>
          )}
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Role Name</th>
                <th>Description</th>
                <th>Assigned Users</th>
                <th>Permissions</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {roles.map((r) => {
                const isSelected = !isCreating && activeRole?.id === r.id;
                const locked =
                  r.id === 'role-platform-admin' ||
                  (r.permissions || []).some((p) => !callerPerms.has(p));

                return (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.name}</strong>
                      {r.isSystem && (
                        <div>
                          <span className="pill-badge" style={{ marginTop: 4 }}>System Role</span>
                        </div>
                      )}
                    </td>
                    <td className="text-muted">{r.description || '—'}</td>
                    <td className="tabular-nums">{r.userCount ?? 0}</td>
                    <td className="tabular-nums">{(r.permissions || []).length}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className={`btn btn--xs ${isSelected ? 'btn--primary' : 'btn--surface'}`}
                          onClick={() => selectRoleForEdit(r)}
                        >
                          <Icon name="edit" size={14} />
                          <span>{canEdit && !locked ? 'Edit Matrix' : 'Inspect'}</span>
                        </button>
                        {canDelete && !locked && (
                          <button
                            type="button"
                            className="btn btn--surface btn--xs"
                            onClick={() => setDeleteTarget(r)}
                          >
                            <Icon name="delete" size={14} />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Role Form + Screen × Action Matrix Table */}
      {(isCreating || activeRole) && (
        <form onSubmit={handleSaveRole} className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h3 className="t-title-lg" style={{ textTransform: 'uppercase', margin: 0 }}>
                {isCreating ? 'New Custom Role' : `Permissions Matrix: ${activeRole?.name}`}
              </h3>
              {activeRoleLocked && (
                <p className="t-label-sm text-orange" style={{ margin: '4px 0 0' }}>
                  Read-only: you cannot modify the Platform Admin role or roles containing permissions you do not hold.
                </p>
              )}
            </div>
            {matrixEditable && (
              <div style={{ display: 'flex', gap: 8 }}>
                {isCreating && (
                  <button
                    type="button"
                    className="btn btn--surface btn--xs"
                    onClick={() => activeRole && selectRoleForEdit(activeRole)}
                  >
                    Cancel
                  </button>
                )}
                <button type="submit" className="btn btn--primary btn--sm">
                  {isCreating ? 'Create Role' : 'Save Role Permissions'}
                </button>
              </div>
            )}
          </div>

          <div className="grid-2" style={{ gap: 12 }}>
            <div>
              <label className="field-label">Role Name</label>
              <input
                required
                disabled={!matrixEditable}
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. News Writer"
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Description</label>
              <input
                disabled={!matrixEditable}
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder="Short summary of duties"
                className="field-input"
              />
            </div>
          </div>

          {extraPerms.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, padding: '8px 12px', borderRadius: 8, background: 'var(--surface-low)', border: '1px solid var(--outline-variant)' }}>
              <span className="t-label-sm text-muted" style={{ alignSelf: 'center' }}>Public Access:</span>
              {extraPerms.map((p) => {
                const locked = !matrixEditable || !callerPerms.has(p.key);
                return (
                  <label key={p.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: locked ? 'not-allowed' : 'pointer' }}>
                    <input
                      type="checkbox"
                      disabled={locked}
                      checked={formPerms.includes(p.key)}
                      onChange={() => togglePerm(p.key)}
                    />
                    <span>{p.label}</span>
                  </label>
                );
              })}
            </div>
          )}

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Screen / Section</th>
                  {MATRIX_ACTIONS.map((action) => (
                    <th key={action} style={{ textAlign: 'center' }}>
                      {MATRIX_LABELS[action]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {screens.map((scr) => (
                  <tr key={scr.key}>
                    <td>
                      <strong>{scr.label}</strong>
                      <div className="t-label-sm text-muted">{scr.group} ({scr.key}.*)</div>
                    </td>
                    {MATRIX_ACTIONS.map((action) => {
                      const supported = scr.actions.includes(action);
                      if (!supported) {
                        return (
                          <td key={action} style={{ textAlign: 'center', color: 'var(--on-surface-variant)' }}>
                            —
                          </td>
                        );
                      }
                      const permKey = `${scr.key}.${action}`;
                      const checked = formPerms.includes(permKey);
                      const disabled = !matrixEditable || !callerPerms.has(permKey);
                      return (
                        <td key={action} style={{ textAlign: 'center' }}>
                          <input
                            type="checkbox"
                            aria-label={`${scr.label} ${action}`}
                            checked={checked}
                            disabled={disabled}
                            onChange={() => togglePerm(permKey)}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete Role "${deleteTarget?.name}"?`}
        message={
          deleteTarget?.userCount > 0
            ? `This role is currently assigned to ${deleteTarget.userCount} user(s). Deleting it will safely detach it from those accounts without deleting their user profiles. Continue?`
            : `Delete the role "${deleteTarget?.name}"? This cannot be undone.`
        }
        confirmLabel="Delete Role"
        busy={confirmBusy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteRole}
      />
    </div>
  );
}
