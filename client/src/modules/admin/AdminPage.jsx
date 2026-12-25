import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api } from '../../services/api.js';
import ContentPanel from './ContentPanel.jsx';
import MessagesPanel from './MessagesPanel.jsx';
import { AuditPanel, SettingsPanel } from './SettingsAuditPanel.jsx';
import { RolesPanel, UsersPanel } from './UsersRolesPanel.jsx';
import { COLLECTION_SCHEMAS, SINGLETON_SCHEMAS, hasAnyPermission, hasPermission } from './cmsConfig.js';

function AdminPage({ user, apiStatus, onRefreshPublic, onRefreshUser, onOpenLogin }) {
  const [tab, setTab] = useState('overview');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwStatus, setPwStatus] = useState('');

  if (!user) {
    return (
      <section className="page-container page-container--narrow-4xl section-py" style={{ flex: 1 }}>
        <div className="surface-card surface-card--accent" style={{ textAlign: 'center', padding: 40 }}>
          <h1 className="t-headline-lg" style={{ textTransform: 'uppercase' }}>
            Staff &amp; Association Console
          </h1>
          <p className="t-body-md text-muted" style={{ margin: '10px 0 20px' }}>
            Please sign in with your district or platform account to manage website content, enquiries, or settings.
          </p>
          <button type="button" className="btn btn--primary" onClick={onOpenLogin}>
            Open Staff Login
          </button>
        </div>
      </section>
    );
  }

  const contentKeys = [
    ...SINGLETON_SCHEMAS.map((s) => s.viewPerm),
    ...COLLECTION_SCHEMAS.map((c) => `${c.prefix}.view`),
  ];

  const tabs = [
    { id: 'overview', label: 'Overview & Security', icon: 'dashboard', show: true },
    { id: 'content', label: 'CMS Content', icon: 'edit', show: hasAnyPermission(user, contentKeys) },
    { id: 'messages', label: 'Visitor Messages', icon: 'inbox', show: hasPermission(user, 'messages.view') },
    { id: 'users', label: 'Staff Accounts', icon: 'people', show: hasPermission(user, 'users.manage') },
    { id: 'roles', label: 'Roles & Permissions', icon: 'key', show: hasAnyPermission(user, ['roles.manage', 'users.manage']) },
    { id: 'settings', label: 'Look & Settings', icon: 'settings', show: hasAnyPermission(user, ['look.edit', 'settings.edit', 'navbar.edit']) },
    { id: 'audit', label: 'Audit Log', icon: 'history', show: hasPermission(user, 'audit.view') },
  ].filter((t) => t.show);

  const activeTab = tabs.some((t) => t.id === tab) ? tab : 'overview';

  async function handlePasswordChange(e) {
    e.preventDefault();
    setPwStatus('');
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setPwStatus('Password updated. All older sessions were invalidated.');
    } catch (err) {
      setPwStatus(err.message);
    }
  }

  return (
    <section className="page-container section-py" style={{ flex: 1 }}>
      <div style={{ marginBottom: 24, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <span className="pill-badge">{user.roleName}</span>
            <span className="pill-badge">
              API Status:{' '}
              {apiStatus === 'online'
                ? 'Connected'
                : apiStatus === 'checking'
                  ? 'Checking...'
                  : 'Offline'}
            </span>
          </div>
          <h1 className="t-headline-lg" style={{ textTransform: 'uppercase', marginTop: 8 }}>
            Association Management Console
          </h1>
        </div>
        <a href="#/" className="btn btn--surface btn--sm">
          <Icon name="arrow_back" size={16} />
          <span>Back to Public Site</span>
        </a>
      </div>

      <div className="admin-shell">
        <aside className="admin-sidebar" aria-label="Admin sections">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`admin-nav-btn${activeTab === t.id ? ' is-active' : ''}`}
            >
              <Icon name={t.icon} size={16} />
              <span>{t.label}</span>
            </button>
          ))}
        </aside>

        <div>
          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="surface-card">
                <h2 className="t-headline-md" style={{ textTransform: 'uppercase' }}>
                  Signed in as {user.name}
                </h2>
                <p className="t-body-md text-muted" style={{ margin: '4px 0 14px' }}>
                  {user.email} • Assigned Role: <strong>{user.roleName}</strong>
                </p>
                <span className="field-label">Active Permission Keys ({user.permissions.length})</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {user.permissions.map((perm) => (
                    <span key={perm} className="pill-badge">
                      {perm}
                    </span>
                  ))}
                </div>
              </div>

              <form onSubmit={handlePasswordChange} className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h3 className="t-title-lg" style={{ textTransform: 'uppercase' }}>
                  Change Password
                </h3>
                <div className="grid-2" style={{ gap: 12 }}>
                  <div>
                    <label className="field-label">Current Password</label>
                    <input
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="field-input"
                    />
                  </div>
                  <div>
                    <label className="field-label">New Password (8+ chars)</label>
                    <input
                      type="password"
                      minLength={8}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="field-input"
                    />
                  </div>
                </div>
                {pwStatus && <p className="t-body-md text-orange" style={{ margin: 0 }}>{pwStatus}</p>}
                <div>
                  <button type="submit" className="btn btn--primary btn--sm">
                    Update Password
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'content' && (
            <ContentPanel user={user} onRefreshPublic={onRefreshPublic} />
          )}
          {activeTab === 'messages' && <MessagesPanel user={user} />}
          {activeTab === 'users' && <UsersPanel />}
          {activeTab === 'roles' && <RolesPanel user={user} onRefreshUser={onRefreshUser} />}
          {activeTab === 'settings' && (
            <SettingsPanel user={user} onRefreshPublic={onRefreshPublic} />
          )}
          {activeTab === 'audit' && <AuditPanel />}
        </div>
      </div>
    </section>
  );
}

export default AdminPage;
