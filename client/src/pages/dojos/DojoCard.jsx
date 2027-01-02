import Icon from '../../components/Icon.jsx';

/**
 * Single training centre card with expandable batch and address details.
 */
function DojoCard({ dojo, isOpen, onToggle }) {
  return (
    <article
      className="surface-card"
      style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--outline)' }}>
          <img
            src={dojo.image || '/images/about_us_background_image_first_page.webp'}
            alt={dojo.imageAlt || dojo.name}
            style={{ width: '100%', height: 224, objectFit: 'cover' }}
            loading="lazy"
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
          <h3 className="t-title-lg" style={{ textTransform: 'uppercase' }}>
            {dojo.name}
          </h3>
          <span className="pill-badge">{dojo.statusBadge}</span>
        </div>

        {isOpen && (
          <div
            style={{
              borderRadius: 8,
              background: 'var(--surface-low)',
              border: '1px solid var(--outline)',
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <p className="t-body-md" style={{ margin: 0 }}>
              <strong className="text-highlight">Locality:</strong>{' '}
              {dojo.localityLabel || dojo.locality}
            </p>
            <p className="t-body-md text-muted" style={{ margin: 0 }}>
              <strong>Address:</strong> {dojo.address}
            </p>
            <p className="t-body-md text-muted" style={{ margin: 0 }}>
              <strong>Disciplines:</strong> {dojo.disciplines}
            </p>
            <p className="t-body-md text-muted" style={{ margin: 0 }}>
              <strong>Batches:</strong> {dojo.batches}
            </p>
            {dojo.contactNumber && (
              <p className="t-body-md text-muted" style={{ margin: 0 }}>
                <strong>Contact:</strong> {dojo.contactNumber}
              </p>
            )}
          </div>
        )}
      </div>

      <button
        type="button"
        className="btn btn--surface"
        style={{ width: '100%' }}
        onClick={onToggle}
      >
        <span>{isOpen ? 'Hide Details' : 'View Details'}</span>
        <Icon name={isOpen ? 'expand_less' : 'expand_more'} size={18} />
      </button>
    </article>
  );
}

export default DojoCard;
