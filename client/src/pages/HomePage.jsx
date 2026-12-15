function HomePage({ theme, data }) {
  const hero = data?.singletons?.homeHero || {};
  const buttons = data?.collections?.homeButtons || [];
  const showButtons = data?.settings?.sectionVisibility?.homeActionButtons !== false;

  const bgImage =
    theme === 'dark'
      ? hero.darkBgImage || '/images/home_screen_background_image_dark_theme.png'
      : hero.lightBgImage || '/images/home_screen_background_image_light_theme.png';

  return (
    <section className="home-hero">
      <img
        src={bgImage}
        alt="Wushu athlete performing an aerial kick with broadsword inside training courtyard"
        className="hero-bg-img"
      />
      <div className="hero-bg-scrim-dark" aria-hidden="true" />

      <div className="page-container section-py" style={{ position: 'relative', zIndex: 10 }}>
        <div className="home-hero-content">
          <h1 className="t-display">
            {hero.headingLine1 || 'From Angul to the World,'}
            <br />
            {hero.headingLine2Prefix || 'Rising Through'}{' '}
            <span className="text-highlight">{hero.headingHighlight || 'Wushu'}</span>
          </h1>

          <div className="light-frost-card light-frost-card--light-only" style={{ maxWidth: 576 }}>
            <p
              className="t-title-lg"
              style={{ margin: 0, textTransform: 'uppercase', letterSpacing: '0.03em' }}
            >
              {hero.tagline || 'EMPOWERING CHAMPIONS, HONORING TRADITION'}
            </p>
            <p className="t-body-lg text-muted" style={{ margin: 0 }}>
              {hero.description}
            </p>
          </div>

          {showButtons && buttons.length > 0 && (
            <div className="hero-actions">
              {buttons.map((btn) => (
                <a
                  key={btn.id || btn.label}
                  href={`#/${String(btn.route || '').replace(/^\/+/, '')}`}
                  className={`btn ${btn.variant === 'primary' ? 'btn--primary' : 'btn--secondary'}`}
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
