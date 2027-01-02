import Icon from '../../components/Icon.jsx';
import {
  createEmptyListRow,
  isStringListField,
  moveListRow,
  removeListRow,
  updateListRow,
} from './cmsConfig.js';

/**
 * Repeatable editor for CMS 'list' fields (arrays of strings or small objects)
 * supporting adding, editing, reordering (move up/down), and removing rows.
 */
function ListFieldControl({ field, value, onChange }) {
  const rows = Array.isArray(value) ? value : [];
  const isStringList = isStringListField(field);
  const subFields = field.itemFields || [];
  const atMax = Boolean(field.maxLength && rows.length >= field.maxLength);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <label className="field-label" style={{ margin: 0 }}>
          {field.label}
        </label>
        <button
          type="button"
          className="btn btn--surface btn--xs"
          disabled={atMax}
          onClick={() => onChange([...rows, createEmptyListRow(field)])}
        >
          <Icon name="add" size={14} />
          <span>Add Row</span>
        </button>
      </div>

      {rows.length === 0 ? (
        <p className="t-label-sm text-muted" style={{ margin: 0 }}>
          No entries added yet.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {rows.map((row, idx) => (
            <div
              key={idx}
              style={{
                padding: 10,
                borderRadius: 8,
                border: '1px solid var(--outline)',
                background: 'var(--surface)',
                display: 'flex',
                flexWrap: 'wrap',
                gap: 8,
                alignItems: 'end',
              }}
            >
              {isStringList ? (
                <div style={{ flex: '1 1 220px', minWidth: 160 }}>
                  <label className="field-label" style={{ fontSize: 11 }}>
                    Entry {idx + 1}
                  </label>
                  <input
                    type="text"
                    maxLength={field.itemMaxLength || 300}
                    value={typeof row === 'string' ? row : ''}
                    onChange={(e) => onChange(updateListRow(rows, idx, e.target.value))}
                    className="field-input"
                  />
                </div>
              ) : (
                <div
                  style={{
                    flex: '1 1 320px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                    gap: 8,
                  }}
                >
                  {subFields.map((sf) => (
                    <div key={sf.name}>
                      <label className="field-label" style={{ fontSize: 11 }}>
                        {sf.label}
                        {sf.required && <span className="text-orange"> *</span>}
                      </label>
                      <input
                        type="text"
                        required={sf.required}
                        maxLength={sf.maxLength}
                        value={row?.[sf.name] ?? ''}
                        onChange={(e) =>
                          onChange(
                            updateListRow(rows, idx, {
                              ...(typeof row === 'object' && row ? row : {}),
                              [sf.name]: e.target.value,
                            }),
                          )
                        }
                        className="field-input"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn--surface btn--xs"
                  aria-label={`Move row ${idx + 1} up`}
                  disabled={idx === 0}
                  onClick={() => onChange(moveListRow(rows, idx, -1))}
                >
                  <Icon name="expand_less" size={14} />
                  <span>Up</span>
                </button>
                <button
                  type="button"
                  className="btn btn--surface btn--xs"
                  aria-label={`Move row ${idx + 1} down`}
                  disabled={idx === rows.length - 1}
                  onClick={() => onChange(moveListRow(rows, idx, 1))}
                >
                  <Icon name="expand_more" size={14} />
                  <span>Down</span>
                </button>
                <button
                  type="button"
                  className="btn btn--surface btn--xs"
                  aria-label={`Remove row ${idx + 1}`}
                  onClick={() => onChange(removeListRow(rows, idx))}
                >
                  <Icon name="delete" size={14} />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ListFieldControl;
