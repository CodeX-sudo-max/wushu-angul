import { hasPermission } from './cmsConfig.js';

function AdminDashboard({
  user,
  activeSummary,
  permittedCollections,
  hasContentAccess,
  onOpenContentSection,
  onSelectTab,
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="surface-card">
        <h2 className="t-headline-md" style={{ textTransform: 'uppercase', margin: 0 }}>
          Welcome, {user.name}
        </h2>
        <p className="t-body-md text-muted" style={{ margin: '6px 0 0' }}>
          Signed in as <strong>{user.roleName}</strong> • {user.permissions.length} permission(s)
          granted.
          {activeSummary?.storageMode && (
            <>
              {' '}
              • Media storage:{' '}
              <strong>
                {activeSummary.storageMode === 'cloudinary' ? 'Cloudinary' : 'Local Fallback'}
              </strong>
            </>
          )}
        </p>
      </div>

      <div className="admin-stat-grid">
        {permittedCollections.slice(0, 8).map((col) => {
          const counts = activeSummary?.collections?.[col.name];
          return (
            <button
              key={col.name}
              type="button"
              className="surface-card admin-stat-card"
              onClick={() => onOpenContentSection(`col:${col.name}`)}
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
            onClick={() => onSelectTab('messages')}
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
            onClick={() => onSelectTab('users')}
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
            onClick={() => onSelectTab('roles')}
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
              No content or administrative modules are currently assigned to your role. Ask an
              administrator to assign permissions to your account.
            </p>
          </div>
        )}
    </div>
  );
}

export default AdminDashboard;
