import FieldControl from './FieldControl.jsx';
import { hasPermission } from './cmsConfig.js';

function ContentSingletonView({
  user,
  activeSingleton,
  singletonForm,
  saving,
  canUpload,
  maxUploadMb,
  onFieldChange,
  onSave,
}) {
  return (
    <form
      onSubmit={onSave}
      noValidate
      className="surface-card"
      style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
    >
      <div>
        <h3 className="t-title-lg" style={{ margin: 0 }}>
          {activeSingleton.label}
        </h3>
        {activeSingleton.description && (
          <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
            {activeSingleton.description}
          </p>
        )}
      </div>
      <div className="grid-2" style={{ gap: 14 }}>
        {activeSingleton.fields.map((field) => (
          <div
            key={field.name}
            style={{
              gridColumn:
                field.type === 'textarea' || field.type === 'list' ? '1 / -1' : undefined,
            }}
          >
            <FieldControl
              field={field}
              value={singletonForm[field.name]}
              canUpload={canUpload}
              maxUploadMb={maxUploadMb}
              onChange={(val) => onFieldChange(field.name, val)}
            />
          </div>
        ))}
      </div>
      {hasPermission(user, activeSingleton.editPerm) && (
        <div>
          <button type="submit" disabled={saving} className="btn btn--primary btn--sm">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      )}
    </form>
  );
}

export default ContentSingletonView;
