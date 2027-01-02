import Icon from '../../components/Icon.jsx';

/**
 * Scroll-reactive association timeline ("Our Journey Through the Years").
 */
function AboutHistory({
  timelineRef,
  timelineProgress,
  milestones,
  initialMilestones,
  extraMilestones,
  timelineExpanded,
  onToggleTimeline,
}) {
  return (
    <section className="section-border-top" style={{ position: 'relative', overflow: 'hidden' }}>
      <img
        src="/images/about_us_our_journey_through_the_years_section_background_image.webp"
        alt=""
        className="hero-bg-img"
        width={1920}
        height={1080}
        loading="lazy"
      />
      <div className="about-hero-overlay" aria-hidden="true" />

      <div className="page-container section-py" style={{ position: 'relative', zIndex: 10 }}>
        {milestones.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 680 }}>
            <div className="bg-photo-copy">
              <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
                04 / OUR HISTORY
              </span>
              <h2 className="t-headline-lg" style={{ textTransform: 'uppercase', marginTop: 6 }}>
                OUR JOURNEY THROUGH THE YEARS
              </h2>
            </div>
            <div className="timeline-card">
              <p className="t-body-md text-muted" style={{ margin: 0 }}>
                No verified history milestones have been published yet. Confirmed association
                milestones will be listed here soon.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid-12" style={{ alignItems: 'start' }}>
            <div
              className="col-span-6"
              style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
            >
              <div className="bg-photo-copy">
                <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
                  04 / OUR HISTORY
                </span>
                <h2 className="t-headline-lg" style={{ textTransform: 'uppercase', marginTop: 6 }}>
                  OUR JOURNEY THROUGH THE YEARS
                </h2>
                <p className="t-body-md" style={{ margin: '8px 0 0' }}>
                  Verified milestones and documented moments from the association&apos;s journey.
                </p>
              </div>

              <div ref={timelineRef} className="timeline-wrap">
                <div className="timeline-track" aria-hidden="true">
                  <div className="timeline-fill" style={{ height: `${timelineProgress}%` }} />
                </div>

                {initialMilestones.map((item, idx) => (
                  <article key={item.id} className="timeline-card">
                    <span
                      className={`timeline-dot${idx === 0 ? ' is-active' : ''}`}
                      aria-hidden="true"
                    />
                    <h3 className="t-title-md">{item.title}</h3>
                    {item.subLabel && (
                      <span
                        className="t-label-sm text-highlight"
                        style={{ display: 'block', marginTop: 4 }}
                      >
                        {item.subLabel}
                      </span>
                    )}
                    <p className="t-body-md text-muted" style={{ margin: '8px 0 0' }}>
                      {item.details}
                    </p>
                  </article>
                ))}

                {timelineExpanded &&
                  extraMilestones.map((item) => (
                    <article key={item.id} className="timeline-card">
                      <span className="timeline-dot is-active" aria-hidden="true" />
                      <h3 className="t-title-md">{item.title}</h3>
                      {item.subLabel && (
                        <span
                          className="t-label-sm text-highlight"
                          style={{ display: 'block', marginTop: 4 }}
                        >
                          {item.subLabel}
                        </span>
                      )}
                      <p className="t-body-md text-muted" style={{ margin: '8px 0 0' }}>
                        {item.details}
                      </p>
                    </article>
                  ))}

                {extraMilestones.length > 0 && (
                  <button
                    type="button"
                    className="btn btn--primary"
                    style={{ width: '100%', textTransform: 'uppercase', letterSpacing: '0.04em' }}
                    onClick={onToggleTimeline}
                  >
                    <span>{timelineExpanded ? 'HIDE TIMELINE' : 'VIEW FULL TIMELINE'}</span>
                    <Icon name="arrow_forward" size={18} />
                  </button>
                )}
              </div>
            </div>

            <div
              className="col-span-6"
              style={{ display: 'flex', flexDirection: 'column', gap: 24 }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div
                  style={{
                    borderRadius: 12,
                    overflow: 'hidden',
                    border: '1px solid var(--outline)',
                  }}
                >
                  <img
                    src="/images/achievements_page_background.webp"
                    alt="Wushu competition highlights"
                    style={{ width: '100%', height: 256, objectFit: 'cover' }}
                    width={1920}
                    height={1080}
                    loading="lazy"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div
                  style={{
                    borderRadius: 12,
                    overflow: 'hidden',
                    border: '1px solid var(--outline)',
                  }}
                >
                  <img
                    src="/images/home_screen_background_image_dark_theme.webp"
                    alt="Wushu form training"
                    style={{ width: '100%', height: 256, objectFit: 'cover' }}
                    width={1920}
                    height={1080}
                    loading="lazy"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default AboutHistory;
