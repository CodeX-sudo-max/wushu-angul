import Icon from '../../components/Icon.jsx';
import { getEventStatus, getEventType, getTodayLocalIso } from '../../utils/eventUtils.js';
import FieldControl from './FieldControl.jsx';
import { hasPermission } from './cmsConfig.js';
import { filterAndSortItems } from './contentFormUtils.js';

const PAGE_SIZE = 10;

function ContentCollectionView({
  user,
  activeCollection,
  items,
  editingItem,
  draftForm,
  saving,
  canUpload,
  maxUploadMb,
  relatedCollections,
  onRetryRelated,
  search,
  visibilityFilter,
  categoryFilter,
  sortBy,
  page,
  onSearchChange,
  onVisibilityFilterChange,
  onCategoryFilterChange,
  onSortByChange,
  onPageChange,
  onStartAdd,
  onStartEdit,
  onCancelEdit,
  onDraftFieldChange,
  onSaveItem,
  onToggleHide,
  onRequestDelete,
}) {
  const filteredItems = filterAndSortItems(items, activeCollection, {
    search,
    visibilityFilter,
    categoryFilter,
    sortBy,
  });
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = filteredItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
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
          <button type="button" className="btn btn--primary btn--xs" onClick={onStartAdd}>
            <Icon name="add" size={16} />
            <span>Add New</span>
          </button>
        )}
      </div>

      {editingItem && (
        <form
          onSubmit={onSaveItem}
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
                  relatedCollections={relatedCollections}
                  onRetryRelated={onRetryRelated}
                  onChange={(val) => onDraftFieldChange(field.name, val)}
                />
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" disabled={saving} className="btn btn--primary btn--xs">
              {saving ? 'Saving...' : 'Save Entry'}
            </button>
            <button type="button" className="btn btn--surface btn--xs" onClick={onCancelEdit}>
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
            onSearchChange(e.target.value);
            onPageChange(1);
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
            onVisibilityFilterChange(e.target.value);
            onPageChange(1);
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
              onCategoryFilterChange(e.target.value);
              onPageChange(1);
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
          onChange={(e) => onSortByChange(e.target.value)}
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
          {items.length === 0
            ? 'No items added yet.'
            : 'No items match your current search or filter.'}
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
                {pagedItems.map((item) => {
                  const thumb =
                    item.image || item.photo || item.thumbnail || item.coverImage || item.logo;
                  return (
                    <tr key={item.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {thumb && (
                            <img
                              src={thumb}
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
                            {item.albumId && (
                              <div className="t-label-sm text-muted">
                                Album:{' '}
                                {relatedCollections?.galleryAlbums?.items?.find(
                                  (a) => a.id === item.albumId,
                                )?.title || item.albumId}
                              </div>
                            )}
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
                              onClick={() => onStartEdit(item)}
                            >
                              <Icon name="edit" size={14} />
                              <span>Edit</span>
                            </button>
                          )}
                          {hasPermission(user, `${activeCollection.prefix}.hide`) && (
                            <button
                              type="button"
                              className="btn btn--surface btn--xs"
                              onClick={() => onToggleHide(item)}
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
                              onClick={() => onRequestDelete(item)}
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
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <span className="t-label-sm text-muted tabular-nums">
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredItems.length)} of {filteredItems.length}
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn--surface btn--xs"
                  disabled={safePage <= 1}
                  onClick={() => onPageChange(Math.max(1, safePage - 1))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn--surface btn--xs"
                  disabled={safePage >= totalPages}
                  onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default ContentCollectionView;
