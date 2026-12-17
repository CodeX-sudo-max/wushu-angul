import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';

function GalleryPage({ view = 'overview', theme, data }) {
  const albums = data?.collections?.galleryAlbums || [];
  const photos = data?.collections?.galleryPhotos || [];
  const videos = data?.collections?.galleryVideos || [];
  const allMedia = data?.collections?.galleryAllMedia || [];

  const [activeAlbumIdx, setActiveAlbumIdx] = useState(2);
  const [lightboxItem, setLightboxItem] = useState(null);
  const [selectedAlbumFilter, setSelectedAlbumFilter] = useState(null);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') setLightboxItem(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const safeAlbumIdx = albums.length > 0 ? activeAlbumIdx % albums.length : 0;
  const mod = (n, m) => (m > 0 ? ((n % m) + m) % m : 0);

  if (view === 'overview') {
    return (
      <div className="gallery-hub">
        <div
          style={{
            position: 'relative',
            zIndex: 20,
            background: 'var(--surface-low)',
            borderBottom: '1px solid var(--outline)',
          }}
        >
          <div
            className="page-container"
            style={{
              paddingTop: 10,
              paddingBottom: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <nav aria-label="Breadcrumb" className="t-label-md" style={{ display: 'flex', gap: 8 }}>
              <a href="#/" className="text-muted">
                Home
              </a>
              <span className="text-muted" aria-hidden="true">
                /
              </span>
              <span>Gallery</span>
            </nav>
            <span
              className="t-label-sm text-muted"
              style={{
                padding: '4px 10px',
                borderRadius: 6,
                background: 'var(--surface-container)',
                border: '1px solid var(--outline)',
              }}
            >
              {theme === 'dark' ? 'Dark Theme' : 'Light Theme'}
            </span>
          </div>
        </div>

        <img
          src="/images/home_screen_background_image_dark_theme.webp"
          alt=""
          className="hero-bg-img"
          width={1920}
          height={1080}
        />
        <div className="about-hero-overlay" aria-hidden="true" />

        <section
          className="page-container"
          style={{
            position: 'relative',
            zIndex: 10,
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            paddingTop: 56,
            paddingBottom: 40,
            gap: 16,
          }}
        >
          <div
            className="light-frost-card light-frost-card--light-only"
            style={{ maxWidth: 720, alignItems: 'center', gap: 14 }}
          >
            <h1 className="t-display" style={{ textTransform: 'uppercase' }}>
              WUSHU GALLERY
            </h1>
            <p className="t-headline-md text-highlight" style={{ textTransform: 'uppercase' }}>
              CHAMPIONSHIP MOMENTS &amp; MEDIA ARCHIVE
            </p>
            <p className="t-body-lg" style={{ margin: 0, maxWidth: 640 }}>
              Relive championship moments, training sessions, and media coverage from Wushu Association of Angul. Explore tournaments, routine demonstrations, combat bouts, and podium celebrations.
            </p>
            <div
              className="t-body-md text-muted"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, paddingTop: 6 }}
            >
              <Icon name="schedule" size={16} />
              <span>Select a category below to explore the archive</span>
              <Icon name="arrow_downward" size={16} />
            </div>
          </div>
        </section>

        <section
          aria-label="Gallery categories"
          className="page-container"
          style={{ position: 'relative', zIndex: 10, paddingBottom: 48 }}
        >
          <div className="grid-4" style={{ gap: 16 }}>
            {[
              { href: '#/gallery/albums', icon: 'photo_library', label: 'ALBUMS' },
              { href: '#/gallery/photos', icon: 'photo_camera', label: 'PHOTOS' },
              { href: '#/gallery/videos', icon: 'smart_display', label: 'VIDEOS' },
              { href: '#/gallery/all', icon: 'grid_view', label: 'ALL MEDIA' },
            ].map((cat) => (
              <a key={cat.href} href={cat.href} className="gallery-cat-card">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
                  <Icon name={cat.icon} size={22} />
                  <span className="t-title-lg" style={{ textTransform: 'uppercase' }}>
                    {cat.label}
                  </span>
                </span>
                <Icon name="arrow_forward" size={18} />
              </a>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (view === 'albums') {
    const len = albums.length;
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
                onClick={() => setActiveAlbumIdx(mod(safeAlbumIdx - 1, len))}
              >
                <Icon name="chevron_left" size={20} />
              </button>
            )}

            <div className="coverflow-stage" style={{ flex: 1, minWidth: 0 }}>
              {farLeft && (
                <button
                  type="button"
                  className="coverflow-side coverflow-side--far"
                  onClick={() => setActiveAlbumIdx(mod(safeAlbumIdx - 2, len))}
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
                  onClick={() => setActiveAlbumIdx(mod(safeAlbumIdx - 1, len))}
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
                    onClick={() => setSelectedAlbumFilter(center)}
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
                  onClick={() => setActiveAlbumIdx(mod(safeAlbumIdx + 1, len))}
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
                  onClick={() => setActiveAlbumIdx(mod(safeAlbumIdx + 2, len))}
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
                onClick={() => setActiveAlbumIdx(mod(safeAlbumIdx + 1, len))}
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
                onClick={() => setSelectedAlbumFilter(null)}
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
                  <button
                    key={item.id}
                    type="button"
                    className="media-card-btn"
                    onClick={() => setLightboxItem(item)}
                  >
                    <img src={item.image} alt={item.title} loading="lazy" />
                  </button>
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
          <button
            key={item.id}
            type="button"
            className="media-card-btn"
            onClick={() => setLightboxItem(item)}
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
        ))}
      </div>
      )}

      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-title"
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxItem(null);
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
                  {lightboxItem.kind === 'video'
                    ? `Video${lightboxItem.duration ? ` • ${lightboxItem.duration}` : ''}`
                    : 'Photo'}
                </span>
                <h2 id="lightbox-title" className="t-title-md">
                  {lightboxItem.title}
                </h2>
              </div>
              <button
                type="button"
                className="btn btn--icon"
                aria-label="Close preview"
                onClick={() => setLightboxItem(null)}
              >
                <Icon name="close" size={18} />
              </button>
            </div>
            <div style={{ padding: 16, background: 'var(--surface)' }}>
              <img
                src={lightboxItem.image}
                alt={lightboxItem.title}
                style={{ width: '100%', maxHeight: 420, objectFit: 'contain', borderRadius: 8 }}
              />
              {lightboxItem.description && (
                <p className="t-body-md text-muted" style={{ margin: '12px 0 0' }}>
                  {lightboxItem.description}
                </p>
              )}
              {lightboxItem.videoUrl && (
                <div style={{ marginTop: 12 }}>
                  <a
                    href={lightboxItem.videoUrl}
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
      )}
    </section>
  );
}

export default GalleryPage;
