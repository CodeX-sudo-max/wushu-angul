import { useEffect, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api } from '../../services/api.js';
import { handleCrestError, resolveCrestUrl } from '../../utils/imageUtils.js';
import AdminAccountPanel from './AdminAccountPanel.jsx';
import AdminDashboard from './AdminDashboard.jsx';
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

  useEffect(() => {
    if (!user || user.mustChangePassword) return undefined;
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

  if (!user) {
    return (
      <section className="page-container page-container--narrow-4xl section-py" style={{ flex: 1 }}>
        <div
          className="surface-card surface-card--accent"
          style={{ textAlign: 'center', padding: 40 }}
        >
          <h1 className="t-headline-lg" style={{ textTransform: 'uppercase' }}>
            Staff &amp; Association Console
          </h1>
          <p className="t-body-md text-muted" style={{ margin: '10px 0 20px' }}>
            Please sign in with your district or platform account to manage website content,
            enquiries, or settings.
          </p>
          <button type="button" className="btn btn--primary" onClick={onOpenLogin}>
            Open Staff Login
          </button>
        </div>
      </section>
    );
  }

  const activeSummary = summary;
  const activeSchema = contentSchema;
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
    {
      id: 'messages',
      label: 'Visitor Messages',
      icon: 'inbox',
      show: hasPermission(user, 'messages.view'),
    },
    { id: 'users', label: 'Users', icon: 'people', show: hasPermission(user, 'users.view') },
    {
      id: 'roles',
      label: 'Roles & Permissions',
      icon: 'key',
      show: hasPermission(user, 'roles.view'),
    },
    { id: 'account', label: 'My Account', icon: 'person', show: true },
    { id: 'settings', label: 'Website Settings', icon: 'settings', show: hasSettingsAccess },
    { id: 'audit', label: 'Audit Log', icon: 'history', show: hasPermission(user, 'audit.view') },
  ];

  const mustChangePw = Boolean(user.mustChangePassword);
  const allowedNavItems = mustChangePw
    ? navItems.filter((item) => item.id === 'account')
    : navItems.filter((item) => item.show);
  const activeTabItem = allowedNavItems.find((t) => t.id === tab) || allowedNavItems[0];
  const activeTab = activeTabItem?.id || 'dashboard';
  const requestedUnauthorized =
    !mustChangePw && !navItems.find((t) => t.id === tab)?.show && tab !== 'dashboard';

  function openContentSection(sectionKey) {
    setContentSection(sectionKey);
    setTab('content');
    setMobileNavOpen(false);
  }

  return (
    <section
      className="page-container section-py"
      style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 20 }}
    >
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
            style={{
              width: 40,
              height: 40,
              borderRadius: 9999,
              objectFit: 'contain',
              flexShrink: 0,
            }}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              <span className="pill-badge">{user.roleName}</span>
              <span className="pill-badge">
                API:{' '}
                {apiStatus === 'online'
                  ? 'Connected'
                  : apiStatus === 'checking'
                    ? 'Checking...'
                    : 'Offline'}
              </span>
            </div>
            <h1 className="t-title-lg" style={{ textTransform: 'uppercase', margin: '4px 0 0' }}>
              Admin Console
            </h1>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ textAlign: 'right' }}>
            <div className="t-title-md" style={{ fontSize: 13 }}>
              {user.name}
            </div>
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
              <span
                className="t-label-sm text-muted"
                style={{ padding: '6px 8px 2px', display: 'block' }}
              >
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
            <div
              style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--outline-variant)' }}
            >
              <button type="button" className="admin-nav-btn" onClick={onLogout}>
                <Icon name="logout" size={16} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </aside>

        <div style={{ minWidth: 0 }}>
          {mustChangePw && (
            <div className="admin-banner admin-banner--error" style={{ marginBottom: 16 }}>
              Password reset active: you must set a new password in My Account before accessing
              other administration features.
            </div>
          )}
          {requestedUnauthorized && (
            <div className="admin-banner admin-banner--error" style={{ marginBottom: 16 }}>
              You do not have permission to view that section.
            </div>
          )}

          {activeTab === 'dashboard' && (
            <AdminDashboard
              user={user}
              activeSummary={activeSummary}
              permittedCollections={permittedCollections}
              hasContentAccess={hasContentAccess}
              onOpenContentSection={openContentSection}
              onSelectTab={setTab}
            />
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
            <AdminAccountPanel user={user} onRefreshUser={onRefreshUser} />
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
