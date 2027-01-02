function HomePage({ theme, data }) {
  const hero = data?.singletons?.homeHero || {};
  const siteName = data?.settings?.siteName || 'ANGUL WUSHU ASSOCIATION';
  const buttons = data?.collections?.homeButtons || [];
  const showButtons = data?.settings?.sectionVisibility?.homeActionButtons !== false;
  const hasHeroCopy = Boolean(
    hero.headingLine1 ||
    hero.headingLine2Prefix ||
    hero.headingHighlight ||
    hero.tagline ||
    hero.description,
  );

  const bgImage =
    theme === 'dark'
      ? hero.darkBgImage || '/images/home_screen_background_image_dark_theme.webp'
      : hero.lightBgImage || '/images/home_screen_background_image_light_theme.webp';

  return (
    <section className="home-hero">
      <img
        src={bgImage}
        alt="Wushu athlete performing an aerial kick with broadsword inside training courtyard"
        className="hero-bg-img"
        width={1920}
        height={1080}
      />

      <div className="page-container section-py" style={{ position: 'relative', zIndex: 10 }}>
        <div className="home-hero-content">
          {hasHeroCopy ? (
            <>
              <h1 className="t-display">
                {hero.headingLine1}
                {hero.headingLine1 && (hero.headingLine2Prefix || hero.headingHighlight) && <br />}
                {hero.headingLine2Prefix}{' '}
                {hero.headingHighlight && (
                  <span className="text-highlight">{hero.headingHighlight}</span>
                )}
              </h1>

              {(hero.tagline || hero.description) && (
                <div
                  className="light-frost-card light-frost-card--light-only"
                  style={{ maxWidth: 576 }}
                >
                  {hero.tagline && (
                    <p
                      className="t-title-lg"
                      style={{ margin: 0, textTransform: 'uppercase', letterSpacing: '0.03em' }}
                    >
                      {hero.tagline}
                    </p>
                  )}
                  {hero.description && (
                    <p className="t-body-lg text-muted" style={{ margin: 0 }}>
                      {hero.description}
                    </p>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              <h1 className="t-display">{siteName}</h1>
              <div
                className="light-frost-card light-frost-card--light-only"
                style={{ maxWidth: 576 }}
              >
                <p className="t-body-lg text-muted" style={{ margin: 0 }}>
                  Official association updates, events, achievements, and verified training centres
                  will be published here soon.
                </p>
              </div>
            </>
          )}

          {showButtons && buttons.length > 0 && (
            <div className="hero-actions">
              {buttons.map((btn) => (
                <a
                  key={btn.id || btn.label}
                  href={`#/${String(btn.route || '').replace(/^\/+/, '')}`}
                  className="btn btn--primary"
                >
                  <span>{btn.label}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default HomePage;
