import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { formatDisplayDate } from '../utils/dateUtils.js';

function NewsPage({ data }) {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [carouselStep, setCarouselStep] = useState(0);

  const announcements = data?.collections?.announcements || [];
  const mediaCoverage = data?.collections?.mediaCoverage || [];
  const previewLimit = data?.settings?.announcementsPreviewCount || 5;
  const showMedia = data?.settings?.sectionVisibility?.newsMediaCoverage !== false;

  const q = query.trim().toLowerCase();

  const filteredAnnouncements = q
    ? announcements.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q),
      )
    : expanded
      ? announcements
      : announcements.slice(0, previewLimit);

  const filteredMedia = q
    ? mediaCoverage.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          (item.outlet || '').toLowerCase().includes(q) ||
          (item.label || '').toLowerCase().includes(q),
      )
    : mediaCoverage;

  const rotatedMedia =
    filteredMedia.length > 0 && !q
      ? filteredMedia.map((_, idx) => filteredMedia[(idx + carouselStep) % filteredMedia.length])
      : filteredMedia;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      {/* Sub-header & Search Bar */}
      <section className="sub-header-bar">
        <div className="page-container sub-header-inner">
          <h1 className="t-headline-md" style={{ textTransform: 'uppercase', fontWeight: 800 }}>
            NEWS
          </h1>

          <div className="search-input-wrap">
            <Icon name="search" size={18} className="search-input-icon" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search announcements, notices, media..."
              aria-label="Search announcements, notices, media"
              className="field-input search-input"
            />
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div style={{ position: 'relative', flex: 1, overflowX: 'clip' }}>
        {/* Section 1: Announcements */}
        <section className="page-container section-py">
          <div style={{ marginBottom: 24 }}>
            <h2 className="t-headline-lg" style={{ textTransform: 'uppercase', fontWeight: 800 }}>
              ANNOUNCEMENTS
            </h2>
            <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
              Recent official notices, circulars, and attached documents.
            </p>
          </div>

          <div className="surface-card surface-card--accent" style={{ padding: 28 }}>
            {filteredAnnouncements.length === 0 ? (
              <p className="t-body-md text-muted" style={{ margin: 0 }}>
                {q
                  ? `No announcements match “${query}”.`
                  : 'No official announcements or circulars have been published yet.'}
              </p>
            ) : (
              <ul className="announcement-list">
                {filteredAnnouncements.map((item) => (
                  <li key={item.id} className="announcement-item">
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                      <span className="orange-dot" aria-hidden="true" />
                      <div>
                        <span className="t-body-lg" style={{ fontWeight: 500 }}>
                          {item.title}
                        </span>
                        {item.description && (
                          <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
                            {item.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                      <span className="t-label-sm text-muted tabular-nums">
                        {formatDisplayDate(item.date)}
                      </span>
                      {item.circularUrl && (
                        <a
                          href={item.circularUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn--surface btn--xs"
                        >
                          PDF
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {!q && announcements.length > previewLimit && (
              <div style={{ paddingTop: 20 }}>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => setExpanded((v) => !v)}
                >
                  {expanded ? 'View Less' : 'View More'}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Section 2: Media Coverage */}
        {showMedia && (
          <section className="page-container" style={{ paddingBottom: 64 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: filteredMedia.length > 1 ? 'space-between' : 'center',
                gap: 16,
                marginBottom: 32,
              }}
            >
              {filteredMedia.length > 1 && (
                <button
                  type="button"
                  className="btn btn--circle"
                  aria-label="Previous media coverage"
                  onClick={() =>
                    setCarouselStep((s) =>
                      filteredMedia.length
                        ? (s - 1 + filteredMedia.length) % filteredMedia.length
                        : 0,
                    )
                  }
                >
                  <Icon name="arrow_back" size={18} />
                </button>
              )}

              <div style={{ textAlign: 'center' }}>
                <h2
                  className="t-headline-lg"
                  style={{ textTransform: 'uppercase', fontWeight: 800 }}
                >
                  MEDIA COVERAGE
                </h2>
                <p className="t-body-md" style={{ margin: '4px 0 0' }}>
                  Verified news features, broadcasts, and association media updates.
                </p>
              </div>

              {filteredMedia.length > 1 && (
                <button
                  type="button"
                  className="btn btn--circle"
                  aria-label="Next media coverage"
                  onClick={() =>
                    setCarouselStep((s) =>
                      filteredMedia.length ? (s + 1) % filteredMedia.length : 0,
                    )
                  }
                >
                  <Icon name="arrow_forward" size={18} />
                </button>
              )}
            </div>

            {rotatedMedia.length === 0 ? (
              <div className="surface-card" style={{ textAlign: 'center' }}>
                <p className="t-body-md text-muted" style={{ margin: 0 }}>
                  {q
                    ? `No media coverage matches “${query}”.`
                    : 'No media coverage has been published yet.'}
                </p>
              </div>
            ) : (
              <div className="grid-4">
                {rotatedMedia.slice(0, 4).map((card) => (
                  <article
                    key={card.id}
                    className="surface-card"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 16,
                      padding: 16,
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <div
                        style={{
                          position: 'relative',
                          borderRadius: 8,
                          overflow: 'hidden',
                          border: '1px solid var(--outline-variant)',
                          aspectRatio: '16 / 9',
                        }}
                      >
                        <img
                          src={
                            card.thumbnail || '/images/home_screen_background_image_dark_theme.webp'
                          }
                          alt={card.title}
                          width={1920}
                          height={1080}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          loading="lazy"
                        />
                        {card.isVideo && (
                          <div
                            style={{
                              position: 'absolute',
                              inset: 0,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              background: 'rgba(15, 16, 20, 0.32)',
                            }}
                          >
                            <span
                              style={{
                                width: 44,
                                height: 44,
                                borderRadius: 9999,
                                background: 'rgba(15, 16, 20, 0.85)',
                                color: '#fff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                border: '1px solid var(--outline)',
                              }}
                            >
                              <Icon name="play_arrow" size={22} />
                            </span>
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            flexWrap: 'wrap',
                          }}
                        >
                          <span
                            className="t-label-sm text-muted"
                            style={{ textTransform: 'uppercase' }}
                          >
                            {card.label || `${card.mediaType} • ${card.outlet}`}
                          </span>
                          {card.date && (
                            <span className="t-label-sm text-muted tabular-nums">
                              {formatDisplayDate(card.date)}
                            </span>
                          )}
                        </div>
                        <h3 className="t-title-md">{card.title}</h3>
                      </div>
                    </div>

                    <a
                      href={card.externalUrl || '#/news'}
                      target={card.externalUrl?.startsWith('http') ? '_blank' : undefined}
                      rel={card.externalUrl?.startsWith('http') ? 'noreferrer' : undefined}
                      className="t-label-md text-highlight"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    >
                      <span>
                        {card.actionLabel || (card.isVideo ? 'Watch Video' : 'Read Article')}
                      </span>
                      <Icon name="arrow_forward" size={16} />
                    </a>
                  </article>
                ))}
              </div>
            )}

            {filteredMedia.length > 1 && (
              <div
                style={{
                  marginTop: 32,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <div
                  className="t-label-md"
                  style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                >
                  <Icon name="arrow_back" size={16} />
                  <span>Scroll Horizontal to View All Coverage</span>
                  <Icon name="arrow_forward" size={16} />
                </div>
                <div className="media-progress-track">
                  <div
                    className="media-progress-thumb"
                    style={{
                      transform: `translateX(${(carouselStep % 2) * 100}%)`,
                    }}
                  />
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

export default NewsPage;
