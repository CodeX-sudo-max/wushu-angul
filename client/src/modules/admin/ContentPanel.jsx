import { useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import ConfirmDialog from './ConfirmDialog.jsx';
import ContentCollectionView from './ContentCollectionView.jsx';
import ContentSectionHeader from './ContentSectionHeader.jsx';
import ContentSingletonView from './ContentSingletonView.jsx';
import { getPermittedCollections, getPermittedSingletons, hasAnyPermission } from './cmsConfig.js';
import { validateSchemaForm } from './contentFormUtils.js';
import { useRelatedCollections } from './useRelatedCollections.js';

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
  const activeSingleton = !isCollection ? visibleSingletons.find((s) => s.key === activeKey) : null;
  const activeCollection = isCollection
    ? visibleCollections.find((c) => c.name === activeKey)
    : null;

  const { relatedCollections, loadRelatedCollection } = useRelatedCollections(
    activeCollection?.fields || activeSingleton?.fields,
    mode,
  );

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

    const validationError = validateSchemaForm(
      activeCollection.fields,
      draftForm,
      relatedCollections,
    );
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
      <ContentSectionHeader
        mode={mode}
        visibleCollections={visibleCollections}
        visibleSingletons={visibleSingletons}
        onSelectMode={requestModeChange}
      />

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
        <ContentSingletonView
          user={user}
          activeSingleton={activeSingleton}
          singletonForm={singletonForm}
          saving={saving}
          canUpload={canUpload}
          maxUploadMb={maxUploadMb}
          onFieldChange={(name, val) => {
            setSingletonForm((prev) => ({ ...prev, [name]: val }));
            setIsDirty(true);
          }}
          onSave={saveSingleton}
        />
      ) : activeCollection ? (
        <ContentCollectionView
          user={user}
          activeCollection={activeCollection}
          items={items}
          editingItem={editingItem}
          draftForm={draftForm}
          saving={saving}
          canUpload={canUpload}
          maxUploadMb={maxUploadMb}
          relatedCollections={relatedCollections}
          onRetryRelated={loadRelatedCollection}
          search={search}
          visibilityFilter={visibilityFilter}
          categoryFilter={categoryFilter}
          sortBy={sortBy}
          page={page}
          onSearchChange={setSearch}
          onVisibilityFilterChange={setVisibilityFilter}
          onCategoryFilterChange={setCategoryFilter}
          onSortByChange={setSortBy}
          onPageChange={setPage}
          onStartAdd={() => {
            const defaults = {};
            activeCollection.fields.forEach((f) => {
              if (f.type === 'select' && !f.optionsCollection)
                defaults[f.name] = f.options?.[0] || '';
              if (f.type === 'boolean') defaults[f.name] = false;
            });
            setDraftForm(defaults);
            setEditingItem('new');
            setIsDirty(false);
          }}
          onStartEdit={(item) => {
            setEditingItem(item.id);
            setDraftForm({ ...item });
            setIsDirty(false);
          }}
          onCancelEdit={() => {
            setEditingItem(null);
            setDraftForm({});
            setIsDirty(false);
          }}
          onDraftFieldChange={(name, val) => {
            setDraftForm((prev) => ({ ...prev, [name]: val }));
            setIsDirty(true);
          }}
          onSaveItem={saveCollectionItem}
          onToggleHide={handleToggleHide}
          onRequestDelete={setDeleteTarget}
        />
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
