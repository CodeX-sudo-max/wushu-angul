/**
 * Hero section with fixed-background parallax, overview copy, stats, and featured image.
 */
function AboutHero({ hero, vis }) {
  return (
    <section className="parallax-hero about-hero-wrap section-border-bottom">
      <div className="parallax-hero-bg" aria-hidden="true">
        <img
          src={hero.heroBgImage || '/images/about_us_background_image_first_page.webp'}
          alt=""
          className="hero-bg-img"
          width={1500}
          height={844}
        />
        <div className="about-hero-overlay" />
      </div>

      <div className="page-container section-py parallax-hero-content">
        <div className="grid-12" style={{ alignItems: 'center' }}>
          <div className="col-span-7" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div className="light-frost-card light-frost-card--light-only" style={{ gap: 16 }}>
              {hero.badge && (
                <div>
                  <span className="pill-badge">{hero.badge}</span>
                </div>
              )}
              {hero.headingLine1 || hero.headingLine2 || hero.headingHighlight ? (
                <>
                  <h1 className="t-display" style={{ textTransform: 'uppercase' }}>
                    {hero.headingLine1}
                    {hero.headingLine1 && <br />}
                    {hero.headingLine2}
                    {hero.headingLine2 && <br />}
                    {hero.headingHighlightPrefix}{' '}
                    {hero.headingHighlight && (
                      <span className="text-highlight">{hero.headingHighlight}</span>
                    )}
                  </h1>
                  {(hero.paragraph1 || hero.paragraph2) && (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 12,
                        maxWidth: '62ch',
                      }}
                    >
                      {hero.paragraph1 && (
                        <p className="t-body-lg" style={{ margin: 0 }}>
                          {hero.paragraph1}
                        </p>
                      )}
                      {hero.paragraph2 && (
                        <p className="t-body-lg" style={{ margin: 0 }}>
                          {hero.paragraph2}
                        </p>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <h1 className="t-display" style={{ textTransform: 'uppercase' }}>
                    ABOUT US
                  </h1>
                  <p className="t-body-lg text-muted" style={{ margin: 0, maxWidth: '62ch' }}>
                    Association background, mission details, and verified figures will be published
                    here soon.
                  </p>
                </>
              )}
            </div>

            {vis.aboutStats !== false &&
              ((hero.stats || []).length > 0 ? (
                <div className="stats-grid-3">
                  {hero.stats.map((stat) => (
                    <div className="stat-card" key={stat.label}>
                      <span
                        className="t-headline-lg text-highlight tabular-nums"
                        style={{ fontWeight: 800 }}
                      >
                        {stat.value}
                      </span>
                      <span
                        className="t-label-sm text-muted"
                        style={{ textTransform: 'uppercase' }}
                      >
                        {stat.label}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="stat-card">
                  <span className="t-body-md text-muted">
                    Verified association statistics will be displayed here once confirmed.
                  </span>
                </div>
              ))}
          </div>

          <div className="col-span-5" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {hero.featurePhoto ? (
              <>
                <div
                  style={{
                    borderRadius: 16,
                    overflow: 'hidden',
                    border: '1px solid var(--outline)',
                    background: 'var(--surface-container)',
                  }}
                >
                  <img
                    src={hero.featurePhoto}
                    alt={hero.featureCaption || 'Wushu association practice'}
                    style={{ width: '100%', height: 384, objectFit: 'cover' }}
                  />
                </div>
                {hero.featureCaption && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '6px 12px',
                      borderRadius: 8,
                      background: 'var(--surface-low)',
                      border: '1px solid var(--outline)',
                    }}
                  >
                    <span className="t-label-sm text-muted" style={{ textTransform: 'uppercase' }}>
                      {hero.featureCaption}
                    </span>
                    <span
                      aria-hidden="true"
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 9999,
                        background: 'var(--brand-orange)',
                      }}
                    />
                  </div>
                )}
              </>
            ) : (
              <div className="surface-card" style={{ textAlign: 'center', padding: 32 }}>
                <p className="t-body-md text-muted" style={{ margin: 0 }}>
                  Featured association photographs will appear here once uploaded.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default AboutHero;
