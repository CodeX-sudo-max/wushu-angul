import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../services/api.js';
import ConfirmDialog from './ConfirmDialog.jsx';
import { UserCreateForm, UserEditForm } from './UserForms.jsx';
import { UsersDirectoryTable } from './UsersDirectoryTable.jsx';
import { canManageUser, hasPermission, hasRoleManagementPermission } from './cmsConfig.js';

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

  const activeRoleManagersCount = useMemo(
    () => users.filter((u) => u.isActive && hasRoleManagementPermission(u.permissions)).length,
    [users],
  );

  const callerPerms = useMemo(() => new Set(user?.permissions || []), [user]);

  const canManageRole = useCallback(
    (role) => {
      if (!role) return false;
      if (role.id === 'role-platform-admin' && !user?.isPlatformAdmin) return false;
      return canManageUser({ id: user?.id, permissions: [...callerPerms] }, role);
    },
    [callerPerms, user?.id, user?.isPlatformAdmin],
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
      setErrorMsg(
        'Password must be 8+ chars with uppercase, lowercase, number, and special symbol.',
      );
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
      setStatus(
        res.temporaryPassword
          ? `Temporary password for ${target.email}: ${res.temporaryPassword} — share securely; user must change password upon sign-in.`
          : res.message || `Password reset completed for ${target.email}.`,
      );
      await load();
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
      {status && (
        <div className="admin-banner admin-banner--success" role="status">
          {status}
        </div>
      )}
      {errorMsg && (
        <div className="admin-banner admin-banner--error" role="alert">
          {errorMsg}
        </div>
      )}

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

      <UsersDirectoryTable
        totalCount={users.length}
        pagedUsers={pagedUsers}
        activeRoleManagersCount={activeRoleManagersCount}
        search={search}
        statusFilter={statusFilter}
        safePage={safePage}
        totalPages={totalPages}
        user={user}
        canEdit={canEdit}
        canHide={canHide}
        canDelete={canDelete}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        onStatusFilterChange={(val) => {
          setStatusFilter(val);
          setPage(1);
        }}
        onPageChange={setPage}
        onEdit={(u) => {
          setEditingUser(u);
          setEditName(u.name);
          setEditRoleIds(u.roleIds || []);
        }}
        onToggleActive={handleToggleActive}
        onResetPassword={handleResetPassword}
        onDelete={setDeleteTarget}
      />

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
