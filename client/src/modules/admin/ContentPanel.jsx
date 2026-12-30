import { useEffect, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api } from '../../services/api.js';
import { getEventStatus, getEventType, getTodayLocalIso } from '../../utils/eventUtils.js';
import ConfirmDialog from './ConfirmDialog.jsx';
import FieldControl from './FieldControl.jsx';
import {
  getPermittedCollections,
  getPermittedSingletons,
  hasAnyPermission,
  hasPermission,
} from './cmsConfig.js';

const PAGE_SIZE = 10;

function ContentPanel({
  user,
  contentSchema = null,
  maxUploadMb = 5,
  initialMode = '',
  onRefreshPublic,
}) {
  const [fetchedSchema, setFetchedSchema] = useState(null);
  const schema = contentSchema || fetchedSchema;

  const [selectedMode, setSelectedMode] = useState(initialMode || '');
  const [items, setItems] = useState([]);
  const [singletonForm, setSingletonForm] = useState({});
  const [editingItem, setEditingItem] = useState(null);
  const [draftForm, setDraftForm] = useState({});
  const [isDirty, setIsDirty] = useState(false);

  const [search, setSearch] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('default');
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [pendingMode, setPendingMode] = useState('');
  const [status, setStatus] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (contentSchema) return undefined;
    let active = true;
    api
      .getContentSchema()
      .then((res) => {
        if (active) setFetchedSchema(res);
      })
      .catch((err) => {
        if (active) setErrorMsg(err.message);
      });
    return () => {
      active = false;
    };
  }, [contentSchema]);

  const visibleSingletons = getPermittedSingletons(schema, user);
  const visibleCollections = getPermittedCollections(schema, user);

  const defaultMode =
    initialMode ||
    (visibleCollections.length > 0
      ? `col:${visibleCollections[0].name}`
      : visibleSingletons.length > 0
        ? `sin:${visibleSingletons[0].key}`
        : '');

  const mode = selectedMode || defaultMode;

  const canUpload = hasAnyPermission(user, schema?.uploadPermissions || []);

  const isCollection = mode.startsWith('col:');
  const activeKey = mode.slice(4);
  const activeSingleton = !isCollection
    ? visibleSingletons.find((s) => s.key === activeKey)
    : null;
  const activeCollection = isCollection
    ? visibleCollections.find((c) => c.name === activeKey)
    : null;

  async function refreshCurrent(targetMode) {
    const activeTarget = targetMode || mode;
    if (!activeTarget) return;
    const isCol = activeTarget.startsWith('col:');
    const key = activeTarget.slice(4);
    try {
      if (isCol) {
        const res = await api.listCollection(key);
        setItems(res.items || []);
      } else {
        const res = await api.getSingleton(key);
        setSingletonForm(res.data || {});
      }
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  useEffect(() => {
    if (!mode) return undefined;
    let active = true;
    const isCol = mode.startsWith('col:');
    const key = mode.slice(4);
    const req = isCol
      ? api.listCollection(key).then((res) => ({ kind: 'col', res }))
      : api.getSingleton(key).then((res) => ({ kind: 'sin', res }));

    req
      .then((payload) => {
        if (!active) return;
        setStatus('');
        setErrorMsg('');
        setEditingItem(null);
        setDraftForm({});
        setIsDirty(false);
        setSearch('');
        setVisibilityFilter('all');
        setCategoryFilter('all');
        setSortBy('default');
        setPage(1);
        if (payload.kind === 'col') {
          setItems(payload.res.items || []);
        } else {
          setSingletonForm(payload.res.data || {});
        }
        setLoading(false);
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(err.message);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [mode]);

  function applyModeSelection(nextMode) {
    setLoading(true);
    setSelectedMode(nextMode);
  }

  function requestModeChange(nextMode) {
    if (isDirty) {
      setPendingMode(nextMode);
      return;
    }
    applyModeSelection(nextMode);
  }

  function filterAndSortItems() {
    if (!activeCollection) return [];
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (visibilityFilter === 'visible' && item.isVisible === false) return false;
      if (visibilityFilter === 'hidden' && item.isVisible !== false) return false;

      if (categoryFilter !== 'all' && activeCollection.filterField) {
        if ((item[activeCollection.filterField] || '') !== categoryFilter) return false;
      }

      if (!q) return true;
      return Object.values(item).some((v) =>
        typeof v === 'string' && v.toLowerCase().includes(q),
      );
    });

    if (sortBy === 'title') {
      return [...list].sort((a, b) =>
        String(a[activeCollection.titleField] || '').localeCompare(
          String(b[activeCollection.titleField] || ''),
        ),
      );
    }
    if (sortBy === 'date') {
      return [...list].sort((a, b) =>
        String(b.iso || b.date || b.year || '').localeCompare(
          String(a.iso || a.date || a.year || ''),
        ),
      );
    }
    if (sortBy === 'order') {
      return [...list].sort(
        (a, b) => Number(a.order ?? a.number ?? 999) - Number(b.order ?? b.number ?? 999),
      );
    }
    return list;
  }

  const filteredItems = filterAndSortItems();
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = filteredItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function validateSchemaForm(fields, values) {
    for (const field of fields) {
      const val = values[field.name];
      const str = val === undefined || val === null ? '' : String(val).trim();
      if (field.required) {
        if (field.type === 'boolean' && typeof val !== 'boolean') {
          return `${field.label} is required.`;
        }
        if (field.type === 'list' && (!Array.isArray(val) || val.length === 0)) {
          return `${field.label} is required.`;
        }
        if (field.type !== 'boolean' && field.type !== 'list' && !str) {
          return `${field.label} is required.`;
        }
      }
      if (
        field.maxLength &&
        field.type !== 'number' &&
        field.type !== 'list' &&
        typeof val === 'string' &&
        val.length > field.maxLength
      ) {
        return `${field.label} must not exceed ${field.maxLength} characters.`;
      }
      if ((field.type === 'upload' || field.format === 'url') && str) {
        if (!str.startsWith('/') && !str.startsWith('#')) {
          try {
            const parsed = new URL(str);
            if (!['http:', 'https:'].includes(parsed.protocol)) {
              return `${field.label} must use http:// or https://.`;
            }
          } catch {
            return `${field.label} must be a valid URL starting with https://.`;
          }
        }
      }
      if (field.format === 'email' && str && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str)) {
        return `${field.label} must be a valid email address.`;
      }
      if (field.type === 'number' && str !== '') {
        const num = Number(val);
        if (Number.isNaN(num)) return `${field.label} must be a number.`;
        if (field.min !== undefined && num < field.min) {
          return `${field.label} must be at least ${field.min}.`;
        }
        if (field.max !== undefined && num > field.max) {
          return `${field.label} must be at most ${field.max}.`;
        }
      }
    }
    return '';
  }

  async function saveSingleton(e) {
    e.preventDefault();
    if (!activeSingleton) return;
    setStatus('');
    setErrorMsg('');

    const validationError = validateSchemaForm(activeSingleton.fields, singletonForm);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSaving(true);
    try {
      await api.updateSingleton(activeSingleton.key, singletonForm);
      setIsDirty(false);
      setStatus('Section updated and published.');
      await onRefreshPublic();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function saveCollectionItem(e) {
    e.preventDefault();
    if (!activeCollection) return;
    setStatus('');
    setErrorMsg('');

    const validationError = validateSchemaForm(activeCollection.fields, draftForm);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSaving(true);
    try {
      if (editingItem === 'new') {
        await api.createItem(activeCollection.name, draftForm);
        setStatus('Entry created and published.');
      } else if (editingItem) {
        await api.updateItem(activeCollection.name, editingItem, draftForm);
        setStatus('Entry updated.');
      }
      setEditingItem(null);
      setDraftForm({});
      setIsDirty(false);
      await refreshCurrent(mode);
      await onRefreshPublic();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleHide(item) {
    if (!activeCollection) return;
    setErrorMsg('');
    try {
      await api.toggleVisibility(activeCollection.name, item.id, item.isVisible === false);
      await refreshCurrent(mode);
      await onRefreshPublic();
      setStatus(
        item.isVisible === false
          ? 'Entry is now visible on the public website.'
          : 'Entry hidden from the public website.',
      );
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function confirmDelete() {
    if (!activeCollection || !deleteTarget) return;
    setConfirmBusy(true);
    setErrorMsg('');
    try {
      await api.deleteItem(activeCollection.name, deleteTarget.id);
      setDeleteTarget(null);
      await refreshCurrent(mode);
      await onRefreshPublic();
      setStatus('Entry permanently deleted.');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setConfirmBusy(false);
    }
  }

  if (!schema) {
    return (
      <div className="surface-card">
        {errorMsg ? (
          <div className="admin-banner admin-banner--error" role="alert">
            {errorMsg}
          </div>
        ) : (
          'Loading CMS content schema...'
        )}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div
        className="surface-card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <h2 className="t-headline-md" style={{ textTransform: 'uppercase' }}>
            CMS Content Manager
          </h2>
          <p className="t-body-md text-muted" style={{ margin: '2px 0 0' }}>
            Only sections permitted by your assigned roles appear here.
          </p>
        </div>

        <select
          aria-label="Select CMS section"
          value={mode}
          onChange={(e) => requestModeChange(e.target.value)}
          className="field-select"
          style={{ width: 320, maxWidth: '100%' }}
        >
          {visibleCollections.length > 0 && (
            <optgroup label="Collections (Multiple Items)">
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
        <div className="admin-banner admin-banner--success" role="status">
          {status}
        </div>
      )}
      {errorMsg && (
        <div className="admin-banner admin-banner--error" role="alert">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="surface-card">Loading section...</div>
      ) : activeSingleton ? (
        <form
          onSubmit={saveSingleton}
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
                  onChange={(val) => {
                    setSingletonForm((prev) => ({ ...prev, [field.name]: val }));
                    setIsDirty(true);
                  }}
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
      ) : activeCollection ? (
        <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <h3 className="t-title-lg" style={{ margin: 0 }}>
                {activeCollection.label} ({items.length})
              </h3>
              {activeCollection.description && (
                <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
                  {activeCollection.description}
                </p>
              )}
            </div>
            {hasPermission(user, `${activeCollection.prefix}.create`) && (
              <button
                type="button"
                className="btn btn--primary btn--xs"
                onClick={() => {
                  const defaults = {};
                  activeCollection.fields.forEach((f) => {
                    if (f.type === 'select') defaults[f.name] = f.options?.[0] || '';
                    if (f.type === 'boolean') defaults[f.name] = false;
                  });
                  setDraftForm(defaults);
                  setEditingItem('new');
                  setIsDirty(false);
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
              noValidate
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
                    style={{
                      gridColumn:
                        field.type === 'textarea' || field.type === 'list' ? '1 / -1' : undefined,
                    }}
                  >
                    <FieldControl
                      field={field}
                      value={draftForm[field.name]}
                      canUpload={canUpload}
                      maxUploadMb={maxUploadMb}
                      onChange={(val) => {
                        setDraftForm((prev) => ({ ...prev, [field.name]: val }));
                        setIsDirty(true);
                      }}
                    />
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" disabled={saving} className="btn btn--primary btn--xs">
                  {saving ? 'Saving...' : 'Save Entry'}
                </button>
                <button
                  type="button"
                  className="btn btn--surface btn--xs"
                  onClick={() => {
                    setEditingItem(null);
                    setDraftForm({});
                    setIsDirty(false);
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search items..."
              aria-label="Search collection items"
              className="field-input"
              style={{ width: 220, flex: '1 1 180px' }}
            />
            <select
              aria-label="Filter by visibility"
              value={visibilityFilter}
              onChange={(e) => {
                setVisibilityFilter(e.target.value);
                setPage(1);
              }}
              className="field-select"
              style={{ width: 150 }}
            >
              <option value="all">All Statuses</option>
              <option value="visible">Shown</option>
              <option value="hidden">Hidden</option>
            </select>
            {activeCollection.filterField && (
              <select
                aria-label={activeCollection.filterLabel}
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="field-select"
                style={{ width: 170 }}
              >
                <option value="all">{activeCollection.filterLabel}</option>
                {(activeCollection.filterOptions || []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            )}
            <select
              aria-label="Sort items"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="field-select"
              style={{ width: 150 }}
            >
              <option value="default">Sort: Latest</option>
              <option value="title">Sort: A–Z</option>
              <option value="date">Sort: Date</option>
              <option value="order">Sort: Order</option>
            </select>
          </div>

          {filteredItems.length === 0 ? (
            <p className="t-body-md text-muted" style={{ margin: 0, padding: '12px 0' }}>
              {items.length === 0 ? 'No items added yet.' : 'No items match your current search or filter.'}
            </p>
          ) : (
            <>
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
                    {pagedItems.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            {(item.image ||
                              item.photo ||
                              item.thumbnail ||
                              item.coverImage ||
                              item.logo) && (
                              <img
                                src={
                                  item.image ||
                                  item.photo ||
                                  item.thumbnail ||
                                  item.coverImage ||
                                  item.logo
                                }
                                alt=""
                                style={{
                                  width: 44,
                                  height: 34,
                                  objectFit: 'cover',
                                  borderRadius: 4,
                                  border: '1px solid var(--outline-variant)',
                                  flexShrink: 0,
                                }}
                              />
                            )}
                            <div>
                              <strong>{item[activeCollection.titleField] || item.id}</strong>
                              {item.date && <div className="t-label-sm text-muted">{item.date}</div>}
                              {item.iso && (
                                <div className="t-label-sm text-muted">
                                  {item.iso} •{' '}
                                  {getEventStatus(item, getTodayLocalIso()) === 'upcoming'
                                    ? 'Upcoming'
                                    : 'Past'}
                                  {getEventType(item) ? ` • ${getEventType(item)}` : ''}
                                </div>
                              )}
                              {item.localityLabel && (
                                <div className="t-label-sm text-muted">{item.localityLabel}</div>
                              )}
                              {item.level && item.year && (
                                <div className="t-label-sm text-muted">
                                  {item.level} • {item.year}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="pill-badge">
                            {item.isVisible === false ? 'Hidden' : 'Shown'}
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
                                  setIsDirty(false);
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
                                <Icon
                                  name={item.isVisible === false ? 'visibility' : 'visibility_off'}
                                  size={14}
                                />
                                <span>{item.isVisible === false ? 'Show' : 'Hide'}</span>
                              </button>
                            )}
                            {hasPermission(user, `${activeCollection.prefix}.delete`) && (
                              <button
                                type="button"
                                className="btn btn--surface btn--xs"
                                onClick={() => setDeleteTarget(item)}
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

              {totalPages > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <span className="t-label-sm text-muted tabular-nums">
                    Showing {(safePage - 1) * PAGE_SIZE + 1}–
                    {Math.min(safePage * PAGE_SIZE, filteredItems.length)} of {filteredItems.length}
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn--surface btn--xs"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      className="btn btn--surface btn--xs"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="surface-card">No content permissions assigned to your account.</div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${activeCollection?.label || 'Item'}?`}
        message={`Delete "${deleteTarget?.[activeCollection?.titleField] || deleteTarget?.id}"? This cannot be undone.`}
        confirmLabel="Delete"
        busy={confirmBusy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />

      <ConfirmDialog
        open={Boolean(pendingMode)}
        title="Discard unsaved changes?"
        message="You have unsaved edits in the current form. Switching sections will discard those changes."
        confirmLabel="Discard Changes"
        onCancel={() => setPendingMode('')}
        onConfirm={() => {
          const next = pendingMode;
          setPendingMode('');
          setIsDirty(false);
          applyModeSelection(next);
        }}
      />
    </div>
  );
}

export default ContentPanel;
