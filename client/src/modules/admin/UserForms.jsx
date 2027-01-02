import Icon from '../../components/Icon.jsx';

export function UserCreateForm({
  name,
  email,
  password,
  selectedRoleIds,
  assignableRoles,
  onNameChange,
  onEmailChange,
  onPasswordChange,
  onToggleRole,
  onSubmit,
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="surface-card"
      style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
    >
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
          <input
            required
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            className="field-input"
          />
        </div>
        <div>
          <label className="field-label">Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            className="field-input"
          />
        </div>
        <div>
          <label className="field-label">Initial Password</label>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            placeholder="8+ chars, upper, lower, number, symbol"
            className="field-input"
          />
        </div>
        <div>
          <label className="field-label">Assigned Roles (Multi-select)</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 4 }}>
            {assignableRoles.map((r) => (
              <label
                key={r.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={selectedRoleIds.includes(r.id)}
                  onChange={() => onToggleRole(r.id)}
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
  );
}

export function UserEditForm({
  editingUser,
  editName,
  editRoleIds,
  assignableRoles,
  onNameChange,
  onToggleRole,
  onSave,
  onCancel,
}) {
  return (
    <form
      onSubmit={onSave}
      className="surface-card"
      style={{
        border: '1px solid var(--brand-orange)',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 className="t-title-lg" style={{ margin: 0 }}>
          Edit Account: {editingUser.email}
        </h3>
        <button type="button" className="btn btn--icon" onClick={onCancel}>
          <Icon name="close" size={18} />
        </button>
      </div>

      <div className="grid-2" style={{ gap: 12 }}>
        <div>
          <label className="field-label">Full Name</label>
          <input
            required
            value={editName}
            onChange={(e) => onNameChange(e.target.value)}
            className="field-input"
          />
        </div>
        <div>
          <label className="field-label">Assigned Roles</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 6 }}>
            {assignableRoles.map((r) => {
              const locked = editingUser.isPlatformAdmin && r.id === 'role-platform-admin';
              return (
                <label
                  key={r.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 13,
                    cursor: locked ? 'not-allowed' : 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    disabled={locked}
                    checked={editRoleIds.includes(r.id)}
                    onChange={() => onToggleRole(r.id)}
                  />
                  <span>{r.name}</span>
                </label>
              );
            })}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <button type="submit" className="btn btn--primary btn--xs">
          Save Changes
        </button>
        <button type="button" className="btn btn--surface btn--xs" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
