import { useCallback, useEffect, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api } from '../../services/api.js';
import { hasPermission } from './cmsConfig.js';

export function UsersPanel() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [roleId, setRoleId] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState('');

  const load = useCallback(async () => {
    try {
      const [uRes, rRes] = await Promise.all([api.listUsers(), api.listRoles()]);
      setUsers(uRes.users || []);
      setRoles(rRes.roles || []);
      setRoleId((prev) => prev || rRes.roles?.[0]?.id || '');
    } catch (err) {
      setStatus(err.message);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([api.listUsers(), api.listRoles()])
      .then(([uRes, rRes]) => {
        if (!active) return;
        setUsers(uRes.users || []);
        setRoles(rRes.roles || []);
        setRoleId((prev) => prev || rRes.roles?.[0]?.id || '');
      })
      .catch((err) => {
        if (active) setStatus(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setStatus('');
    try {
      await api.createUser({ name, email, roleId, password });
      setName('');
      setEmail('');
      setPassword('');
      setStatus('Staff account created.');
      await load();
    } catch (err) {
      setStatus(err.message);
    }
  }

  async function handleUpdate(id, patch) {
    try {
      await api.updateUser(id, patch);
      setStatus('Account updated.');
      await load();
    } catch (err) {
      setStatus(err.message);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <form onSubmit={handleCreate} className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 className="t-headline-md" style={{ textTransform: 'uppercase' }}>
          Create Staff Account
        </h2>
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
            <label className="field-label">Role</label>
            <select value={roleId} onChange={(e) => setRoleId(e.target.value)} className="field-select">
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label">Temporary Password (8+ chars)</label>
            <input
              type="password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field-input"
            />
          </div>
        </div>
        {status && <p className="t-body-md text-orange" style={{ margin: 0 }}>{status}</p>}
        <div>
          <button type="submit" className="btn btn--primary btn--sm">
            <Icon name="add" size={16} />
            <span>Create Staff User</span>
          </button>
        </div>
      </form>

      <div className="surface-card">
        <h3 className="t-title-lg" style={{ textTransform: 'uppercase', marginBottom: 12 }}>
          Staff Directory ({users.length})
        </h3>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Assigned Role</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    <select
                      aria-label={`Role for ${u.email}`}
                      value={u.roleId}
                      onChange={(e) => handleUpdate(u.id, { roleId: e.target.value })}
                      className="field-select"
                      style={{ width: 200, padding: '6px 10px' }}
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn--surface btn--xs"
                      onClick={() => handleUpdate(u.id, { isActive: !u.isActive })}
                    >
                      {u.isActive ? 'Active' : 'Disabled'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function RolesPanel({ user, onRefreshUser }) {
  const [roles, setRoles] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [status, setStatus] = useState('');

  const canManageRoles = hasPermission(user, 'roles.manage');

  const load = useCallback(async () => {
    try {
      const [rRes, pRes] = await Promise.all([api.listRoles(), api.listPermissions()]);
      setRoles(rRes.roles || []);
      setCatalog(pRes.permissions || []);
      setSelectedRoleId((prev) => prev || rRes.roles?.[0]?.id || '');
    } catch (err) {
      setStatus(err.message);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([api.listRoles(), api.listPermissions()])
      .then(([rRes, pRes]) => {
        if (!active) return;
        setRoles(rRes.roles || []);
        setCatalog(pRes.permissions || []);
        setSelectedRoleId((prev) => prev || rRes.roles?.[0]?.id || '');
      })
      .catch((err) => {
        if (active) setStatus(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeRole = roles.find((r) => r.id === selectedRoleId) || roles[0] || null;

  async function togglePermission(permKey) {
    if (!activeRole || !canManageRoles) return;
    const hasIt = activeRole.permissions.includes(permKey);
    const nextPerms = hasIt
      ? activeRole.permissions.filter((p) => p !== permKey)
      : [...activeRole.permissions, permKey];

    try {
      await api.updateRole(activeRole.id, { permissions: nextPerms });
      setStatus(`Updated ${activeRole.name} permissions.`);
      await load();
      await onRefreshUser();
    } catch (err) {
      setStatus(err.message);
    }
  }

  async function handleCreateRole(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      const res = await api.createRole({
        name: newName.trim(),
        description: newDesc.trim(),
        permissions: ['public.view'],
      });
      setNewName('');
      setNewDesc('');
      setStatus(`Created custom role "${res.role.name}".`);
      await load();
      setSelectedRoleId(res.role.id);
    } catch (err) {
      setStatus(err.message);
    }
  }

  const groups = Array.from(new Set(catalog.map((p) => p.group)));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 className="t-headline-md" style={{ textTransform: 'uppercase' }}>
              Roles &amp; Permissions Matrix
            </h2>
            <p className="t-body-md text-muted" style={{ margin: '2px 0 0' }}>
              Assign granular permissions to roles or create custom roles without changing code.
            </p>
          </div>
          <select
            aria-label="Select role to edit"
            value={activeRole?.id || ''}
            onChange={(e) => setSelectedRoleId(e.target.value)}
            className="field-select"
            style={{ width: 240 }}
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.permissions.length})
              </option>
            ))}
          </select>
        </div>

        {status && <p className="t-body-md text-orange" style={{ margin: 0 }}>{status}</p>}

        {activeRole && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p className="t-body-md text-muted" style={{ margin: 0 }}>
              {activeRole.description}
            </p>
            <div className="grid-2" style={{ gap: 16 }}>
              {groups.map((grp) => (
                <div
                  key={grp}
                  style={{
                    borderRadius: 8,
                    border: '1px solid var(--outline)',
                    padding: 14,
                    background: 'var(--surface-low)',
                  }}
                >
                  <h3 className="t-title-md text-highlight" style={{ marginBottom: 10 }}>
                    {grp}
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {catalog
                      .filter((p) => p.group === grp)
                      .map((perm) => {
                        const checked = activeRole.permissions.includes(perm.key);
                        return (
                          <label
                            key={perm.key}
                            style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={!canManageRoles}
                              onChange={() => togglePermission(perm.key)}
                            />
                            <span>
                              <code>{perm.key}</code> — <span className="text-muted">{perm.label}</span>
                            </span>
                          </label>
                        );
                      })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {canManageRoles && (
        <form onSubmit={handleCreateRole} className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 className="t-title-lg" style={{ textTransform: 'uppercase' }}>
            Create Custom Role
          </h3>
          <div className="grid-2" style={{ gap: 12 }}>
            <div>
              <label className="field-label">Role Name</label>
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Tournament Coordinator"
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Description</label>
              <input
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Short summary of duties"
                className="field-input"
              />
            </div>
          </div>
          <div>
            <button type="submit" className="btn btn--primary btn--sm">
              Create Role
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
