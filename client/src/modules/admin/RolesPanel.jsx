import { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api } from '../../services/api.js';
import ConfirmDialog from './ConfirmDialog.jsx';
import RoleMatrixEditor from './RoleMatrixEditor.jsx';
import { hasPermission } from './cmsConfig.js';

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

  const load = useCallback(
    async (keepId) => {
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
    },
    [selectedRoleId],
  );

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

      <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <h2 className="t-headline-md" style={{ textTransform: 'uppercase', margin: 0 }}>
              Roles Directory ({roles.length})
            </h2>
            <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
              Roles are completely dynamic combinations of permissions. Users with multiple roles
              receive combined access.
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
                          <span className="pill-badge" style={{ marginTop: 4 }}>
                            System Role
                          </span>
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

      {(isCreating || activeRole) && (
        <RoleMatrixEditor
          isCreating={isCreating}
          activeRole={activeRole}
          activeRoleLocked={activeRoleLocked}
          matrixEditable={matrixEditable}
          formName={formName}
          formDesc={formDesc}
          formPerms={formPerms}
          screens={screens}
          extraPerms={extraPerms}
          callerPerms={callerPerms}
          onNameChange={setFormName}
          onDescChange={setFormDesc}
          onTogglePerm={togglePerm}
          onCancelCreate={() => activeRole && selectRoleForEdit(activeRole)}
          onSubmit={handleSaveRole}
        />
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
