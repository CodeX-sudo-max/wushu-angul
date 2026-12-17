import { useEffect, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api } from '../../services/api.js';
import { getEventStatus, getEventType, getTodayLocalIso } from '../../utils/eventUtils.js';
import { COLLECTION_SCHEMAS, SINGLETON_SCHEMAS, hasPermission } from './cmsConfig.js';

function FieldControl({ field, value, onChange, canUpload }) {
  const [uploading, setUploading] = useState(false);

  async function handleFilePick(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const reader = new FileReader();
      const b64 = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await api.uploadFile({
        fileName: file.name,
        mimeType: file.type,
        dataBase64: b64,
      });
      onChange(res.file.url);
    } catch (err) {
      alert(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <label className="field-label">{field.label}</label>
      {field.type === 'textarea' ? (
        <textarea
          rows={3}
          required={field.required}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          className="field-textarea"
        />
      ) : field.type === 'select' ? (
        <select
          value={value ?? field.options?.[0] ?? ''}
          onChange={(e) => onChange(e.target.value)}
          className="field-select"
        >
          {(field.options || []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      ) : field.type === 'checkbox' ? (
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', minHeight: 40 }}>
          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={(e) => onChange(e.target.checked)}
          />
          <span className="t-body-md">{field.checkboxLabel || 'Enabled'}</span>
        </label>
      ) : field.type === 'upload' ? (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            type="text"
            required={field.required}
            value={value ?? ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="/images/... or upload file"
            className="field-input"
            style={{ flex: 1, minWidth: 180 }}
          />
          {canUpload && (
            <label className="btn btn--surface btn--xs" style={{ cursor: 'pointer' }}>
              <Icon name="upload" size={14} />
              <span>{uploading ? 'Uploading...' : 'Upload'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={handleFilePick}
                style={{ display: 'none' }}
              />
            </label>
          )}
        </div>
      ) : (
        <input
          type={field.type === 'number' ? 'number' : 'text'}
          required={field.required}
          value={value ?? ''}
          onChange={(e) =>
            onChange(field.type === 'number' ? Number(e.target.value) : e.target.value)
          }
          className="field-input"
        />
      )}
    </div>
  );
}

function ContentPanel({ user, onRefreshPublic }) {
  const visibleSingletons = SINGLETON_SCHEMAS.filter((s) => hasPermission(user, s.viewPerm));
  const visibleCollections = COLLECTION_SCHEMAS.filter((c) =>
    hasPermission(user, `${c.prefix}.view`),
  );

  const [mode, setMode] = useState(() =>
    visibleCollections.length > 0 ? `col:${visibleCollections[0].name}` : visibleSingletons[0] ? `sin:${visibleSingletons[0].key}` : '',
  );
  const [items, setItems] = useState([]);
  const [singletonForm, setSingletonForm] = useState({});
  const [editingItem, setEditingItem] = useState(null);
  const [draftForm, setDraftForm] = useState({});
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const canUpload = [
    'gallery.create',
    'gallery.edit',
    'media.create',
    'media.edit',
    'announcements.create',
    'announcements.edit',
    'events.create',
    'events.edit',
    'spotlight.edit',
    'dojos.create',
    'dojos.edit',
    'coaches.create',
    'coaches.edit',
    'members.create',
    'members.edit',
    'affiliations.create',
    'affiliations.edit',
    'about.edit',
    'home.edit',
    'look.edit',
  ].some((k) => hasPermission(user, k));

  const isCollection = mode.startsWith('col:');
  const activeKey = mode.slice(4);
  const activeSingleton = !isCollection
    ? visibleSingletons.find((s) => s.key === activeKey)
    : null;
  const activeCollection = isCollection
    ? visibleCollections.find((c) => c.name === activeKey)
    : null;

  async function loadCurrent() {
    if (!mode) return;
    setLoading(true);
    setStatus('');
    setEditingItem(null);
    setDraftForm({});
    try {
      if (isCollection && activeCollection) {
        const res = await api.listCollection(activeCollection.name);
        setItems(res.items || []);
      } else if (activeSingleton) {
        const res = await api.getSingleton(activeSingleton.key);
        setSingletonForm(res.data || {});
      }
    } catch (err) {
      setStatus(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!mode) return;
    let active = true;
    const req =
      isCollection && activeCollection
        ? api.listCollection(activeCollection.name).then((res) => ({ kind: 'col', res }))
        : activeSingleton
          ? api.getSingleton(activeSingleton.key).then((res) => ({ kind: 'sin', res }))
          : null;

    if (!req) return;
    req
      .then((payload) => {
        if (!active) return;
        setStatus('');
        setEditingItem(null);
        setDraftForm({});
        if (payload.kind === 'col') {
          setItems(payload.res.items || []);
        } else {
          setSingletonForm(payload.res.data || {});
        }
        setLoading(false);
      })
      .catch((err) => {
        if (active) {
          setStatus(err.message);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [mode, isCollection, activeCollection, activeSingleton]);

  async function saveSingleton(e) {
    e.preventDefault();
    if (!activeSingleton) return;
    setStatus('');
    try {
      await api.updateSingleton(activeSingleton.key, singletonForm);
      setStatus('Section updated and published.');
      await onRefreshPublic();
    } catch (err) {
      setStatus(err.message);
    }
  }

  async function saveCollectionItem(e) {
    e.preventDefault();
    if (!activeCollection) return;
    setStatus('');
    try {
      if (editingItem === 'new') {
        await api.createItem(activeCollection.name, draftForm);
        setStatus('Item created.');
      } else if (editingItem) {
        await api.updateItem(activeCollection.name, editingItem, draftForm);
        setStatus('Item updated.');
      }
      setEditingItem(null);
      setDraftForm({});
      await loadCurrent();
      await onRefreshPublic();
    } catch (err) {
      setStatus(err.message);
    }
  }

  async function handleToggleHide(item) {
    if (!activeCollection) return;
    try {
      await api.toggleVisibility(activeCollection.name, item.id, item.isVisible === false);
      await loadCurrent();
      await onRefreshPublic();
    } catch (err) {
      setStatus(err.message);
    }
  }

  async function handleDelete(item) {
    if (!activeCollection) return;
    try {
      await api.deleteItem(activeCollection.name, item.id);
      setStatus('Item deleted.');
      await loadCurrent();
      await onRefreshPublic();
    } catch (err) {
      setStatus(err.message);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="surface-card" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 className="t-headline-md" style={{ textTransform: 'uppercase' }}>
            CMS Content Manager
          </h2>
          <p className="t-body-md text-muted" style={{ margin: '2px 0 0' }}>
            Only sections permitted by your assigned permissions are shown.
          </p>
        </div>

        <select
          aria-label="Select CMS section"
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          className="field-select"
          style={{ width: 300, maxWidth: '100%' }}
        >
          {visibleCollections.length > 0 && (
            <optgroup label="List Sections (Many Items)">
              {visibleCollections.map((c) => (
                <option key={c.name} value={`col:${c.name}`}>
                  {c.label}
                </option>
              ))}
            </optgroup>
          )}
          {visibleSingletons.length > 0 && (
            <optgroup label="Page Sections (Single Item)">
              {visibleSingletons.map((s) => (
                <option key={s.key} value={`sin:${s.key}`}>
                  {s.label}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </div>

      {status && (
        <p className="t-body-md text-orange" role="status" style={{ margin: 0 }}>
          {status}
        </p>
      )}

      {loading ? (
        <div className="surface-card">Loading section...</div>
      ) : activeSingleton ? (
        <form onSubmit={saveSingleton} className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3 className="t-title-lg">{activeSingleton.label}</h3>
          <div className="grid-2" style={{ gap: 14 }}>
            {activeSingleton.fields.map((field) => (
              <div
                key={field.name}
                style={{ gridColumn: field.type === 'textarea' ? '1 / -1' : undefined }}
              >
                <FieldControl
                  field={field}
                  value={singletonForm[field.name]}
                  canUpload={canUpload}
                  onChange={(val) => setSingletonForm((prev) => ({ ...prev, [field.name]: val }))}
                />
              </div>
            ))}
          </div>
          {hasPermission(user, activeSingleton.editPerm) && (
            <div>
              <button type="submit" className="btn btn--primary btn--sm">
                Save Changes
              </button>
            </div>
          )}
        </form>
      ) : activeCollection ? (
        <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <h3 className="t-title-lg">
              {activeCollection.label} ({items.length})
            </h3>
            {hasPermission(user, `${activeCollection.prefix}.create`) && (
              <button
                type="button"
                className="btn btn--primary btn--xs"
                onClick={() => {
                  const defaults = {};
                  activeCollection.fields.forEach((f) => {
                    if (f.type === 'select') defaults[f.name] = f.options?.[0] || '';
                    if (f.type === 'checkbox') defaults[f.name] = false;
                  });
                  setDraftForm(defaults);
                  setEditingItem('new');
                }}
              >
                <Icon name="add" size={16} />
                <span>Add New</span>
              </button>
            )}
          </div>

          {editingItem && (
            <form
              onSubmit={saveCollectionItem}
              style={{
                padding: 16,
                borderRadius: 8,
                background: 'var(--surface-low)',
                border: '1px solid var(--brand-orange)',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <h4 className="t-title-md" style={{ margin: 0 }}>
                {editingItem === 'new' ? 'Create New Entry' : 'Edit Entry'}
              </h4>
              <div className="grid-2" style={{ gap: 12 }}>
                {activeCollection.fields.map((field) => (
                  <div
                    key={field.name}
                    style={{ gridColumn: field.type === 'textarea' ? '1 / -1' : undefined }}
                  >
                    <FieldControl
                      field={field}
                      value={draftForm[field.name]}
                      canUpload={canUpload}
                      onChange={(val) => setDraftForm((prev) => ({ ...prev, [field.name]: val }))}
                    />
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn btn--primary btn--xs">
                  Save Entry
                </button>
                <button
                  type="button"
                  className="btn btn--surface btn--xs"
                  onClick={() => {
                    setEditingItem(null);
                    setDraftForm({});
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Title / Label</th>
                  <th>Visibility</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item[activeCollection.titleField] || item.id}</strong>
                      {item.date && <div className="t-label-sm text-muted">{item.date}</div>}
                      {item.iso && (
                        <div className="t-label-sm text-muted">
                          {item.iso} • {getEventStatus(item, getTodayLocalIso()) === 'upcoming' ? 'Upcoming' : 'Past'}
                          {getEventType(item) ? ` • ${getEventType(item)}` : ''}
                        </div>
                      )}
                    </td>
                    <td>
                      <span className="pill-badge">
                        {item.isVisible === false ? 'Hidden' : 'Visible'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {hasPermission(user, `${activeCollection.prefix}.edit`) && (
                          <button
                            type="button"
                            className="btn btn--surface btn--xs"
                            onClick={() => {
                              setEditingItem(item.id);
                              setDraftForm({ ...item });
                            }}
                          >
                            <Icon name="edit" size={14} />
                            <span>Edit</span>
                          </button>
                        )}
                        {hasPermission(user, `${activeCollection.prefix}.hide`) && (
                          <button
                            type="button"
                            className="btn btn--surface btn--xs"
                            onClick={() => handleToggleHide(item)}
                          >
                            <Icon name={item.isVisible === false ? 'visibility' : 'visibility_off'} size={14} />
                            <span>{item.isVisible === false ? 'Show' : 'Hide'}</span>
                          </button>
                        )}
                        {hasPermission(user, `${activeCollection.prefix}.delete`) && (
                          <button
                            type="button"
                            className="btn btn--surface btn--xs"
                            onClick={() => handleDelete(item)}
                          >
                            <Icon name="delete" size={14} />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="surface-card">No content permissions assigned to your account.</div>
      )}
    </div>
  );
}

export default ContentPanel;
