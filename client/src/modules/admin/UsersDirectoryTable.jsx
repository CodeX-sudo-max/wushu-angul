import Icon from '../../components/Icon.jsx';
import { canManageUser, hasRoleManagementPermission } from './cmsConfig.js';

export function UsersDirectoryTable({
  totalCount,
  pagedUsers,
  activeRoleManagersCount,
  search,
  statusFilter,
  safePage,
  totalPages,
  user,
  canEdit,
  canHide,
  canDelete,
  onSearchChange,
  onStatusFilterChange,
  onPageChange,
  onEdit,
  onToggleActive,
  onResetPassword,
  onDelete,
}) {
  return (
    <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <h3 className="t-title-lg" style={{ textTransform: 'uppercase', margin: 0 }}>
          Accounts Directory ({totalCount})
        </h3>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search name, email, role..."
            className="field-input"
            style={{ width: 220 }}
          />
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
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
              const canModifyTarget = canManageUser(user, u);
              const isLastActiveRoleManager =
                u.isActive &&
                hasRoleManagementPermission(u.permissions) &&
                activeRoleManagersCount <= 1;

              return (
                <tr key={u.id}>
                  <td>
                    <strong>{u.name}</strong>
                    {targetProtected && (
                      <div>
                        <span className="pill-badge" style={{ marginTop: 4 }}>
                          Protected Platform Admin
                        </span>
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
                          <span key={r.id} className="pill-badge">
                            {r.name}
                          </span>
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
                          onClick={() => onEdit(u)}
                        >
                          <Icon name="edit" size={14} />
                          <span>Edit</span>
                        </button>
                      )}
                      {canHide &&
                        !targetProtected &&
                        !isSelf &&
                        canModifyTarget &&
                        !(u.isActive && isLastActiveRoleManager) && (
                          <button
                            type="button"
                            className="btn btn--surface btn--xs"
                            onClick={() => onToggleActive(u)}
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
                          onClick={() => onResetPassword(u)}
                        >
                          <Icon name="key" size={14} />
                          <span>Reset PW</span>
                        </button>
                      )}
                      {canDelete &&
                        !targetProtected &&
                        !isSelf &&
                        canModifyTarget &&
                        !(u.isActive && isLastActiveRoleManager) && (
                          <button
                            type="button"
                            className="btn btn--surface btn--xs"
                            onClick={() => onDelete(u)}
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
          <span className="t-label-sm text-muted">
            Page {safePage} of {totalPages}
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn--surface btn--xs"
              disabled={safePage <= 1}
              onClick={() => onPageChange(safePage - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn btn--surface btn--xs"
              disabled={safePage >= totalPages}
              onClick={() => onPageChange(safePage + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
