import { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api } from '../../services/api.js';
import ConfirmDialog from './ConfirmDialog.jsx';
import { UserCreateForm, UserEditForm } from './UserForms.jsx';
import { hasPermission } from './cmsConfig.js';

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
        <UserCreateForm
          name={name}
          email={email}
          password={password}
          selectedRoleIds={selectedRoleIds}
          assignableRoles={assignableRoles}
          onNameChange={setName}
          onEmailChange={setEmail}
          onPasswordChange={setPassword}
          onToggleRole={(id) => toggleRoleSelection(selectedRoleIds, setSelectedRoleIds, id)}
          onSubmit={handleCreate}
        />
      )}

      {editingUser && (
        <UserEditForm
          editingUser={editingUser}
          editName={editName}
          editRoleIds={editRoleIds}
          assignableRoles={assignableRoles}
          onNameChange={setEditName}
          onToggleRole={(id) => toggleRoleSelection(editRoleIds, setEditRoleIds, id)}
          onSave={handleSaveEdit}
          onCancel={() => setEditingUser(null)}
        />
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
                      <span className="pill-badge">{u.isActive ? 'Active' : 'Disabled'}</span>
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
