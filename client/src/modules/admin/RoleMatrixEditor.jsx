const MATRIX_ACTIONS = ['view', 'create', 'edit', 'hide', 'delete'];
const MATRIX_LABELS = {
  view: 'View',
  create: 'Create',
  edit: 'Edit',
  hide: 'Hide / Show',
  delete: 'Delete',
};

function RoleMatrixEditor({
  isCreating,
  activeRole,
  activeRoleLocked,
  matrixEditable,
  formName,
  formDesc,
  formPerms,
  screens,
  extraPerms,
  callerPerms,
  onNameChange,
  onDescChange,
  onTogglePerm,
  onCancelCreate,
  onSubmit,
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="surface-card"
      style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div>
          <h3 className="t-title-lg" style={{ textTransform: 'uppercase', margin: 0 }}>
            {isCreating ? 'New Custom Role' : `Permissions Matrix: ${activeRole?.name}`}
          </h3>
          {activeRoleLocked && (
            <p className="t-label-sm text-orange" style={{ margin: '4px 0 0' }}>
              Read-only: you cannot modify the Platform Admin role or roles containing permissions
              you do not hold.
            </p>
          )}
        </div>
        {matrixEditable && (
          <div style={{ display: 'flex', gap: 8 }}>
            {isCreating && (
              <button type="button" className="btn btn--surface btn--xs" onClick={onCancelCreate}>
                Cancel
              </button>
            )}
            <button type="submit" className="btn btn--primary btn--sm">
              {isCreating ? 'Create Role' : 'Save Role Permissions'}
            </button>
          </div>
        )}
      </div>

      <div className="grid-2" style={{ gap: 12 }}>
        <div>
          <label className="field-label">Role Name</label>
          <input
            required
            disabled={!matrixEditable}
            value={formName}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="e.g. News Writer"
            className="field-input"
          />
        </div>
        <div>
          <label className="field-label">Description</label>
          <input
            disabled={!matrixEditable}
            value={formDesc}
            onChange={(e) => onDescChange(e.target.value)}
            placeholder="Short summary of duties"
            className="field-input"
          />
        </div>
      </div>

      {extraPerms.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 16,
            padding: '8px 12px',
            borderRadius: 8,
            background: 'var(--surface-low)',
            border: '1px solid var(--outline-variant)',
          }}
        >
          <span className="t-label-sm text-muted" style={{ alignSelf: 'center' }}>
            Public Access:
          </span>
          {extraPerms.map((p) => {
            const locked = !matrixEditable || !callerPerms.has(p.key);
            return (
              <label
                key={p.key}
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
                  checked={formPerms.includes(p.key)}
                  onChange={() => onTogglePerm(p.key)}
                />
                <span>{p.label}</span>
              </label>
            );
          })}
        </div>
      )}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Screen / Section</th>
              {MATRIX_ACTIONS.map((action) => (
                <th key={action} style={{ textAlign: 'center' }}>
                  {MATRIX_LABELS[action]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {screens.map((scr) => (
              <tr key={scr.key}>
                <td>
                  <strong>{scr.label}</strong>
                  <div className="t-label-sm text-muted">
                    {scr.group} ({scr.key}.*)
                  </div>
                </td>
                {MATRIX_ACTIONS.map((action) => {
                  const supported = scr.actions.includes(action);
                  if (!supported) {
                    return (
                      <td
                        key={action}
                        style={{ textAlign: 'center', color: 'var(--on-surface-variant)' }}
                      >
                        —
                      </td>
                    );
                  }
                  const permKey = `${scr.key}.${action}`;
                  const checked = formPerms.includes(permKey);
                  const disabled = !matrixEditable || !callerPerms.has(permKey);
                  return (
                    <td key={action} style={{ textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        aria-label={`${scr.label} ${action}`}
                        checked={checked}
                        disabled={disabled}
                        onChange={() => onTogglePerm(permKey)}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </form>
  );
}

export default RoleMatrixEditor;
