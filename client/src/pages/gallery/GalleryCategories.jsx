import Icon from '../../components/Icon.jsx';

const CATEGORY_CARDS = [
  { href: '#/gallery/albums', icon: 'photo_library', label: 'ALBUMS' },
  { href: '#/gallery/photos', icon: 'photo_camera', label: 'PHOTOS' },
  { href: '#/gallery/videos', icon: 'smart_display', label: 'VIDEOS' },
  { href: '#/gallery/all', icon: 'grid_view', label: 'ALL MEDIA' },
];

/**
 * Gallery overview hub with category navigation cards.
 */
function GalleryCategories({ theme }) {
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
        src="/images/gallery_first_page_background.webp"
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
            Relive championship moments, training sessions, and media coverage from Wushu
            Association of Angul. Explore tournaments, routine demonstrations, combat bouts, and
            podium celebrations.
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
          {CATEGORY_CARDS.map((cat) => (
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

export default GalleryCategories;
