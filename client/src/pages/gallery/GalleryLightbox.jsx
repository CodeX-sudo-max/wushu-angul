import Icon from '../../components/Icon.jsx';

/**
 * Lightbox preview modal for selected photos and videos.
 */
function GalleryLightbox({ item, onClose }) {
  if (!item) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-title"
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div
          style={{
            padding: '16px 24px',
            borderBottom: '1px solid var(--outline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <div>
            <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
              {item.kind === 'video'
                ? `Video${item.duration ? ` • ${item.duration}` : ''}`
                : 'Photo'}
            </span>
            <h2 id="lightbox-title" className="t-title-md">
              {item.title}
            </h2>
          </div>
          <button
            type="button"
            className="btn btn--icon"
            aria-label="Close preview"
            onClick={onClose}
          >
            <Icon name="close" size={18} />
          </button>
        </div>
        <div style={{ padding: 16, background: 'var(--surface)' }}>
          <img
            src={item.image}
            alt={item.title}
            style={{ width: '100%', maxHeight: 420, objectFit: 'contain', borderRadius: 8 }}
          />
          {item.description && (
            <p className="t-body-md text-muted" style={{ margin: '12px 0 0' }}>
              {item.description}
            </p>
          )}
          {item.videoUrl && (
            <div style={{ marginTop: 12 }}>
              <a
                href={item.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn--primary btn--sm"
              >
                <span>Open Video Link</span>
                <Icon name="arrow_forward" size={16} />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default GalleryLightbox;
