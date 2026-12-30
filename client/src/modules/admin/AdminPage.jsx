import { useEffect, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api } from '../../services/api.js';
import { resolveCrestUrl, handleCrestError } from '../../utils/imageUtils.js';
import ContentPanel from './ContentPanel.jsx';
import MessagesPanel from './MessagesPanel.jsx';
import { AuditPanel, SettingsPanel } from './SettingsAuditPanel.jsx';
import { RolesPanel, UsersPanel } from './UsersRolesPanel.jsx';
import {
  getPermittedCollections,
  getPermittedSingletons,
  hasAnyPermission,
  hasPermission,
} from './cmsConfig.js';

function passwordChecks(pw) {
  return {
    length: pw.length >= 8,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    digit: /\d/.test(pw),
    symbol: /[^A-Za-z0-9]/.test(pw),
  };
}

function AdminPage({
  user,
  apiStatus,
  settings,
  theme,
  onToggleTheme,
  onRefreshPublic,
  onRefreshUser,
  onOpenLogin,
  onLogout,
}) {
  const [tab, setTab] = useState('dashboard');
  const [contentSection, setContentSection] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [summary, setSummary] = useState(null);
  const [contentSchema, setContentSchema] = useState(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwStatus, setPwStatus] = useState('');
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    Promise.all([
      api.getAdminSummary().catch(() => null),
      api.getContentSchema().catch(() => null),
    ]).then(([sumRes, schemaRes]) => {
      if (!active) return;
      if (sumRes) setSummary(sumRes);
      if (schemaRes) setContentSchema(schemaRes);
    });
    return () => {
      active = false;
    };
  }, [user, tab]);

  const activeSummary = user ? summary : null;
  const activeSchema = user ? contentSchema : null;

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

  const permittedSingletons = getPermittedSingletons(activeSchema, user);
  const permittedCollections = getPermittedCollections(activeSchema, user);
  const hasContentAccess = permittedSingletons.length > 0 || permittedCollections.length > 0;
  const hasSettingsAccess = hasAnyPermission(user, [
    'look.view',
    'look.edit',
    'settings.view',
    'settings.edit',
    'navbar.view',
    'navbar.edit',
  ]);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', show: true },
    { id: 'content', label: 'Content Management', icon: 'edit', show: hasContentAccess },
    { id: 'messages', label: 'Visitor Messages', icon: 'inbox', show: hasPermission(user, 'messages.view') },
    { id: 'users', label: 'Users', icon: 'people', show: hasPermission(user, 'users.view') },
    { id: 'roles', label: 'Roles & Permissions', icon: 'key', show: hasPermission(user, 'roles.view') },
    { id: 'account', label: 'My Account', icon: 'person', show: true },
    { id: 'settings', label: 'Website Settings', icon: 'settings', show: hasSettingsAccess },
    { id: 'audit', label: 'Audit Log', icon: 'history', show: hasPermission(user, 'audit.view') },
  ];

  const allowedNavItems = navItems.filter((item) => item.show);
  const activeTabItem = allowedNavItems.find((t) => t.id === tab) || allowedNavItems[0];
  const activeTab = activeTabItem?.id || 'dashboard';
  const requestedUnauthorized = !navItems.find((t) => t.id === tab)?.show && tab !== 'dashboard';

  const pwCheck = passwordChecks(newPassword);
  const isNewPwStrong = Object.values(pwCheck).every(Boolean);

  async function handlePasswordChange(e) {
    e.preventDefault();
    setPwStatus('');
    setPwError('');

    if (!isNewPwStrong) {
      setPwError('New password must satisfy all complexity rules listed below.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New password and confirm password do not match.');
      return;
    }

    try {
      await api.changePassword(currentPassword, newPassword, confirmPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwStatus('Password updated cleanly. Earlier sessions were signed out.');
    } catch (err) {
      setPwError(err.message);
    }
  }

  function openContentSection(sectionKey) {
    setContentSection(sectionKey);
    setTab('content');
    setMobileNavOpen(false);
  }

  return (
    <section className="page-container section-py" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Admin Top Navigation Bar */}
      <header className="admin-topbar surface-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          <button
            type="button"
            className="btn btn--surface btn--xs admin-mobile-toggle"
            aria-label="Toggle admin menu"
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen((v) => !v)}
          >
            <Icon name={mobileNavOpen ? 'close' : 'menu'} size={18} />
          </button>

          <img
            src={resolveCrestUrl(settings?.crestUrl)}
            alt="Association Crest"
            onError={handleCrestError}
            width={40}
            height={40}
            style={{ width: 40, height: 40, borderRadius: 9999, objectFit: 'contain', flexShrink: 0 }}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              <span className="pill-badge">{user.roleName}</span>
              <span className="pill-badge">
                API: {apiStatus === 'online' ? 'Connected' : apiStatus === 'checking' ? 'Checking...' : 'Offline'}
              </span>
            </div>
            <h1 className="t-title-lg" style={{ textTransform: 'uppercase', margin: '4px 0 0' }}>
              Admin Console
            </h1>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ textAlign: 'right' }}>
            <div className="t-title-md" style={{ fontSize: 13 }}>{user.name}</div>
            <div className="t-label-sm text-muted">{user.email}</div>
          </div>

          <button
            type="button"
            className="btn btn--surface btn--xs"
            aria-label="Toggle light/dark theme"
            onClick={onToggleTheme}
          >
            <Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} size={16} />
          </button>

          <a href="#/" className="btn btn--surface btn--xs">
            <Icon name="arrow_back" size={16} />
            <span>Public Site</span>
          </a>

          {onLogout && (
            <button type="button" className="btn btn--surface btn--xs" onClick={onLogout}>
              <Icon name="logout" size={16} />
              <span>Logout</span>
            </button>
          )}
        </div>
      </header>

      <div className="admin-shell">
        <aside
          className={`admin-sidebar${mobileNavOpen ? ' is-open' : ''}`}
          aria-label="Admin sections"
        >
          {allowedNavItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setMobileNavOpen(false);
              }}
              className={`admin-nav-btn${activeTab === item.id ? ' is-active' : ''}`}
            >
              <Icon name={item.icon} size={16} />
              <span>{item.label}</span>
            </button>
          ))}

          {hasContentAccess && activeTab === 'content' && (
            <div className="admin-sidebar-sublist">
              <span className="t-label-sm text-muted" style={{ padding: '6px 8px 2px', display: 'block' }}>
                Sections ({permittedCollections.length + permittedSingletons.length})
              </span>
              {permittedCollections.map((col) => {
                const key = `col:${col.name}`;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => openContentSection(key)}
                    className={`admin-subnav-btn${contentSection === key ? ' is-active' : ''}`}
                  >
                    {col.label}
                  </button>
                );
              })}
              {permittedSingletons.map((sin) => {
                const key = `sin:${sin.key}`;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => openContentSection(key)}
                    className={`admin-subnav-btn${contentSection === key ? ' is-active' : ''}`}
                  >
                    {sin.label}
                  </button>
                );
              })}
            </div>
          )}

          {onLogout && (
            <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--outline-variant)' }}>
              <button
                type="button"
                className="admin-nav-btn"
                onClick={onLogout}
              >
                <Icon name="logout" size={16} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </aside>

        <div style={{ minWidth: 0 }}>
          {requestedUnauthorized && (
            <div className="admin-banner admin-banner--error" style={{ marginBottom: 16 }}>
              You do not have permission to view that section.
            </div>
          )}

          {activeTab === 'dashboard' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="surface-card">
                <h2 className="t-headline-md" style={{ textTransform: 'uppercase', margin: 0 }}>
                  Welcome, {user.name}
                </h2>
                <p className="t-body-md text-muted" style={{ margin: '6px 0 0' }}>
                  Signed in as <strong>{user.roleName}</strong> • {user.permissions.length} permission(s) granted.
                  {activeSummary?.storageMode && (
                    <> • Media storage: <strong>{activeSummary.storageMode === 'cloudinary' ? 'Cloudinary' : 'Local Fallback'}</strong></>
                  )}
                </p>
              </div>

              {/* Dynamic summary cards strictly for user's permitted modules */}
              <div className="admin-stat-grid">
                {permittedCollections.slice(0, 8).map((col) => {
                  const counts = activeSummary?.collections?.[col.name];
                  return (
                    <button
                      key={col.name}
                      type="button"
                      className="surface-card admin-stat-card"
                      onClick={() => openContentSection(`col:${col.name}`)}
                    >
                      <span className="t-label-sm text-muted">{col.pageGroup}</span>
                      <strong className="t-title-md">{col.label}</strong>
                      <span className="t-headline-md text-highlight tabular-nums">
                        {counts ? counts.total : 'Open'}
                      </span>
                      {counts && counts.hidden > 0 && (
                        <span className="t-label-sm text-muted">{counts.hidden} hidden</span>
                      )}
                    </button>
                  );
                })}

                {hasPermission(user, 'messages.view') && (
                  <button
                    type="button"
                    className="surface-card admin-stat-card"
                    onClick={() => setTab('messages')}
                  >
                    <span className="t-label-sm text-muted">Inbox</span>
                    <strong className="t-title-md">Visitor Messages</strong>
                    <span className="t-headline-md text-highlight tabular-nums">
                      {activeSummary?.messagesCount ?? 'Open'}
                    </span>
                  </button>
                )}

                {hasPermission(user, 'users.view') && (
                  <button
                    type="button"
                    className="surface-card admin-stat-card"
                    onClick={() => setTab('users')}
                  >
                    <span className="t-label-sm text-muted">Administration</span>
                    <strong className="t-title-md">Users &amp; Staff</strong>
                    <span className="t-headline-md text-highlight tabular-nums">
                      {activeSummary?.usersCount ?? 'Open'}
                    </span>
                  </button>
                )}

                {hasPermission(user, 'roles.view') && (
                  <button
                    type="button"
                    className="surface-card admin-stat-card"
                    onClick={() => setTab('roles')}
                  >
                    <span className="t-label-sm text-muted">Governance</span>
                    <strong className="t-title-md">Dynamic Roles</strong>
                    <span className="t-headline-md text-highlight tabular-nums">
                      {activeSummary?.rolesCount ?? 'Open'}
                    </span>
                  </button>
                )}
              </div>

              {!hasContentAccess &&
                !hasPermission(user, 'messages.view') &&
                !hasPermission(user, 'users.view') &&
                !hasPermission(user, 'roles.view') && (
                  <div className="surface-card">
                    <p className="t-body-md text-muted" style={{ margin: 0 }}>
                      No content or administrative modules are currently assigned to your role. Ask an administrator to assign permissions to your account.
                    </p>
                  </div>
                )}
            </div>
          )}

          {activeTab === 'content' && hasContentAccess && (
            <ContentPanel
              key={contentSection || 'default'}
              user={user}
              contentSchema={activeSchema}
              maxUploadMb={settings?.maxUploadMb || 5}
              initialMode={contentSection}
              onRefreshPublic={onRefreshPublic}
            />
          )}

          {activeTab === 'messages' && hasPermission(user, 'messages.view') && (
            <MessagesPanel user={user} />
          )}

          {activeTab === 'users' && hasPermission(user, 'users.view') && (
            <UsersPanel user={user} onRefreshUser={onRefreshUser} />
          )}

          {activeTab === 'roles' && hasPermission(user, 'roles.view') && (
            <RolesPanel user={user} onRefreshUser={onRefreshUser} />
          )}

          {activeTab === 'account' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="surface-card">
                <h2 className="t-headline-md" style={{ textTransform: 'uppercase', margin: 0 }}>
                  My Account Profile
                </h2>
                <p className="t-body-md text-muted" style={{ margin: '6px 0 14px' }}>
                  {user.name} • {user.email} • Assigned Roles: <strong>{user.roleName}</strong>
                </p>
                <span className="field-label">Active Permissions ({user.permissions.length})</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {user.permissions.length === 0 ? (
                    <span className="t-body-md text-muted">No permissions assigned.</span>
                  ) : (
                    user.permissions.map((perm) => (
                      <span key={perm} className="pill-badge">
                        {perm}
                      </span>
                    ))
                  )}
                </div>
              </div>

              <form onSubmit={handlePasswordChange} className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h3 className="t-title-lg" style={{ textTransform: 'uppercase', margin: 0 }}>
                  Change Password
                </h3>
                <div className="grid-3" style={{ gap: 12 }}>
                  <div>
                    <label htmlFor="pw-current" className="field-label">Current Password</label>
                    <input
                      id="pw-current"
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="field-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="pw-new" className="field-label">New Password</label>
                    <input
                      id="pw-new"
                      type="password"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="field-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="pw-confirm" className="field-label">Confirm New Password</label>
                    <input
                      id="pw-confirm"
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="field-input"
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: 12 }}>
                  <span className={pwCheck.length ? 'text-highlight' : 'text-muted'}>• 8+ chars</span>
                  <span className={pwCheck.upper ? 'text-highlight' : 'text-muted'}>• Uppercase</span>
                  <span className={pwCheck.lower ? 'text-highlight' : 'text-muted'}>• Lowercase</span>
                  <span className={pwCheck.digit ? 'text-highlight' : 'text-muted'}>• Number</span>
                  <span className={pwCheck.symbol ? 'text-highlight' : 'text-muted'}>• Symbol</span>
                </div>

                {pwStatus && <div className="admin-banner admin-banner--success" role="status">{pwStatus}</div>}
                {pwError && <div className="admin-banner admin-banner--error" role="alert">{pwError}</div>}

                <div>
                  <button type="submit" className="btn btn--primary btn--sm">
                    Update Password
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'settings' && hasSettingsAccess && (
            <SettingsPanel user={user} onRefreshPublic={onRefreshPublic} />
          )}

          {activeTab === 'audit' && hasPermission(user, 'audit.view') && <AuditPanel />}
        </div>
      </div>
    </section>
  );
}

export default AdminPage;
