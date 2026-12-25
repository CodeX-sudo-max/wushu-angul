import Icon from '../../components/Icon.jsx';

const mod = (n, m) => (m > 0 ? ((n % m) + m) % m : 0);

function MediaThumbnailCard({ item, onSelect }) {
  return (
    <button
      type="button"
      className="media-card-btn"
      onClick={() => onSelect(item)}
    >
      <img src={item.image} alt={item.alt || item.title} loading="lazy" />
      {item.kind === 'video' && (
        <>
          <span
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <span
              style={{
                width: 48,
                height: 48,
                borderRadius: 9999,
                background: 'rgba(15, 16, 20, 0.82)',
                border: '1px solid var(--brand-orange)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="play_arrow" size={24} />
            </span>
          </span>
          {item.duration && (
            <span
              className="font-mono t-label-sm tabular-nums"
              style={{
                position: 'absolute',
                bottom: 10,
                right: 10,
                padding: '2px 8px',
                borderRadius: 6,
                background: 'rgba(15, 16, 20, 0.9)',
                border: '1px solid var(--outline)',
                color: '#fff',
              }}
            >
              {item.duration}
            </span>
          )}
        </>
      )}
    </button>
  );
}

/**
 * Renders either the albums coverflow carousel + album items or a photo/video media grid.
 */
function GalleryGrid({
  view,
  albums,
  photos,
  videos,
  allMedia,
  activeAlbumIdx,
  onChangeAlbumIdx,
  selectedAlbumFilter,
  onSelectAlbumFilter,
  onOpenLightbox,
}) {
  if (view === 'albums') {
    const len = albums.length;
    const safeAlbumIdx = len > 0 ? activeAlbumIdx % len : 0;
    const center = albums[safeAlbumIdx];
    const farLeft = len > 1 ? albums[mod(safeAlbumIdx - 2, len)] : null;
    const nearLeft = len > 1 ? albums[mod(safeAlbumIdx - 1, len)] : null;
    const nearRight = len > 1 ? albums[mod(safeAlbumIdx + 1, len)] : null;
    const farRight = len > 1 ? albums[mod(safeAlbumIdx + 2, len)] : null;

    const albumLinkedMedia = selectedAlbumFilter
      ? [
          ...photos
            .filter((p) => p.albumId === selectedAlbumFilter.id)
            .map((p) => ({ ...p, kind: 'photo' })),
          ...videos
            .filter((v) => v.albumId === selectedAlbumFilter.id)
            .map((v) => ({ ...v, image: v.thumbnail, kind: 'video' })),
        ]
      : [];

    return (
      <section className="page-container section-py" style={{ flex: 1 }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 10,
            marginBottom: 40,
          }}
        >
          <div
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <span style={{ width: 96 }} className="hide-xs" aria-hidden="true" />
            <h1 className="t-display" style={{ textTransform: 'uppercase' }}>
              ALBUMS
            </h1>
            <a href="#/gallery" className="btn btn--surface btn--sm">
              <Icon name="arrow_back" size={16} />
              <span>Back</span>
            </a>
          </div>
          <p className="t-body-md text-muted" style={{ margin: 0 }}>
            Browse event collections, championships, and training camps
          </p>
        </div>

        {len === 0 ? (
          <div className="surface-card" style={{ textAlign: 'center', padding: 32 }}>
            <p className="t-body-md text-muted" style={{ margin: 0 }}>
              No gallery albums have been added yet.
            </p>
          </div>
        ) : (
          center && (
            <div className="coverflow-stage">
              {len > 1 && (
                <button
                  type="button"
                  className="btn btn--circle"
                  aria-label="Previous album"
                  onClick={() => onChangeAlbumIdx(mod(safeAlbumIdx - 1, len))}
                >
                  <Icon name="chevron_left" size={20} />
                </button>
              )}

              <div className="coverflow-stage" style={{ flex: 1, minWidth: 0 }}>
                {farLeft && (
                  <button
                    type="button"
                    className="coverflow-side coverflow-side--far"
                    onClick={() => onChangeAlbumIdx(mod(safeAlbumIdx - 2, len))}
                  >
                    <img
                      src={farLeft.coverImage}
                      alt={farLeft.title}
                      loading="lazy"
                      style={{ width: '100%', height: 144, objectFit: 'cover' }}
                    />
                    <div style={{ padding: 8 }}>
                      <span className="t-label-md" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {farLeft.title}
                      </span>
                    </div>
                  </button>
                )}

                {nearLeft && (
                  <button
                    type="button"
                    className="coverflow-side coverflow-side--near"
                    onClick={() => onChangeAlbumIdx(mod(safeAlbumIdx - 1, len))}
                  >
                    <img
                      src={nearLeft.coverImage}
                      alt={nearLeft.title}
                      loading="lazy"
                      style={{ width: '100%', height: 192, objectFit: 'cover' }}
                    />
                    <div style={{ padding: 12 }}>
                      <span className="t-label-lg" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {nearLeft.title}
                      </span>
                      <span className="t-label-md text-muted" style={{ display: 'block' }}>
                        {nearLeft.shortMeta}
                      </span>
                    </div>
                  </button>
                )}

                <article className="coverflow-center">
                  <img
                    src={center.coverImage}
                    alt={center.title}
                    style={{ width: '100%', height: 320, objectFit: 'cover' }}
                  />
                  <div
                    style={{
                      padding: 24,
                      borderTop: '1px solid var(--outline)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 16,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <h2 className="t-title-lg" style={{ textTransform: 'uppercase' }}>
                        {center.title}
                      </h2>
                      <p className="t-body-md text-muted tabular-nums" style={{ margin: '4px 0 0' }}>
                        {center.meta}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={() => onSelectAlbumFilter(center)}
                    >
                      <span>View Photos and Videos</span>
                      <Icon name="arrow_forward" size={16} />
                    </button>
                  </div>
                </article>

                {nearRight && (
                  <button
                    type="button"
                    className="coverflow-side coverflow-side--near"
                    onClick={() => onChangeAlbumIdx(mod(safeAlbumIdx + 1, len))}
                  >
                    <img
                      src={nearRight.coverImage}
                      alt={nearRight.title}
                      loading="lazy"
                      style={{ width: '100%', height: 192, objectFit: 'cover' }}
                    />
                    <div style={{ padding: 12 }}>
                      <span className="t-label-lg" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {nearRight.title}
                      </span>
                      <span className="t-label-md text-muted" style={{ display: 'block' }}>
                        {nearRight.shortMeta}
                      </span>
                    </div>
                  </button>
                )}

                {farRight && (
                  <button
                    type="button"
                    className="coverflow-side coverflow-side--far"
                    onClick={() => onChangeAlbumIdx(mod(safeAlbumIdx + 2, len))}
                  >
                    <img
                      src={farRight.coverImage}
                      alt={farRight.title}
                      loading="lazy"
                      style={{ width: '100%', height: 144, objectFit: 'cover' }}
                    />
                    <div style={{ padding: 8 }}>
                      <span className="t-label-md" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {farRight.title}
                      </span>
                    </div>
                  </button>
                )}
              </div>

              {len > 1 && (
                <button
                  type="button"
                  className="btn btn--circle"
                  aria-label="Next album"
                  onClick={() => onChangeAlbumIdx(mod(safeAlbumIdx + 1, len))}
                >
                  <Icon name="chevron_right" size={20} />
                </button>
              )}
            </div>
          )
        )}

        {selectedAlbumFilter && (
          <div style={{ marginTop: 48 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 16,
              }}
            >
              <h3 className="t-headline-md" style={{ textTransform: 'uppercase' }}>
                {selectedAlbumFilter.title} — Media
              </h3>
              <button
                type="button"
                className="btn btn--surface btn--xs"
                onClick={() => onSelectAlbumFilter(null)}
              >
                Close Album View
              </button>
            </div>
            {albumLinkedMedia.length === 0 ? (
              <p className="t-body-md text-muted">
                No individual items linked to this album yet.{' '}
                <a href="#/gallery/all" className="text-highlight">
                  Browse All Media →
                </a>
              </p>
            ) : (
              <div className="grid-3">
                {albumLinkedMedia.map((item) => (
                  <MediaThumbnailCard key={item.id} item={item} onSelect={onOpenLightbox} />
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    );
  }

  const gridItems =
    view === 'photos'
      ? photos.map((p) => ({ ...p, kind: 'photo' }))
      : view === 'videos'
        ? videos.map((v) => ({ ...v, image: v.thumbnail, kind: 'video' }))
        : allMedia;

  const headingTitle =
    view === 'photos' ? 'PHOTOS' : view === 'videos' ? 'VIDEOS' : 'ALL';

  return (
    <section className="page-container section-py" style={{ flex: 1 }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          marginBottom: 32,
        }}
      >
        <h1 className="t-headline-lg" style={{ textTransform: 'uppercase' }}>
          {headingTitle}
        </h1>
        <a href="#/gallery" className="btn btn--surface btn--sm">
          <Icon name="arrow_back" size={16} />
          <span>Back to Gallery</span>
        </a>
      </div>

      {gridItems.length === 0 ? (
        <div className="surface-card" style={{ textAlign: 'center', padding: 32 }}>
          <p className="t-body-md text-muted" style={{ margin: 0 }}>
            {view === 'photos'
              ? 'No gallery photos have been added yet.'
              : view === 'videos'
                ? 'No gallery videos have been added yet.'
                : 'No gallery media items have been added yet.'}
          </p>
        </div>
      ) : (
        <div className="grid-3">
          {gridItems.map((item) => (
            <MediaThumbnailCard key={item.id} item={item} onSelect={onOpenLightbox} />
          ))}
        </div>
      )}
    </section>
  );
}

export default GalleryGrid;
