import Icon from '../../components/Icon.jsx';

/**
 * Community mission, core pillars, testimonials carousel, and affiliations sections.
 */
export function AboutCommunitySection({ community }) {
  const isEmpty =
    !community.caption &&
    !community.heading &&
    !community.paragraph1 &&
    !community.paragraph2 &&
    !community.image &&
    (community.pillars || []).length === 0;

  return (
    <section className="page-container section-py section-border-top">
      {isEmpty ? (
        <div className="surface-card" style={{ textAlign: 'center', padding: 32 }}>
          <h2 className="t-headline-md" style={{ textTransform: 'uppercase' }}>
            WUSHU COMMUNITY
          </h2>
          <p className="t-body-md text-muted" style={{ margin: '8px 0 0' }}>
            Community overview, photos, and core pillars will appear here once published.
          </p>
        </div>
      ) : (
        <div className="grid-12" style={{ alignItems: 'stretch' }}>
          <div className="col-span-7" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {community.caption && (
              <span className="t-label-sm text-muted" style={{ textTransform: 'uppercase' }}>
                {community.caption}
              </span>
            )}
            {community.image ? (
              <div
                style={{
                  borderRadius: 12,
                  overflow: 'hidden',
                  border: '1px solid var(--outline)',
                  flex: 1,
                }}
              >
                <img
                  src={community.image}
                  alt={community.heading || 'Angul Wushu community'}
                  style={{ width: '100%', height: '100%', minHeight: 320, objectFit: 'cover' }}
                  loading="lazy"
                />
              </div>
            ) : (
              <div
                className="surface-card"
                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <p className="t-body-md text-muted" style={{ margin: 0 }}>
                  Community photograph pending confirmation.
                </p>
              </div>
            )}
          </div>

          <div className="col-span-5">
            <article
              className="surface-card"
              style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 24,
                padding: 32,
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h2 className="t-headline-md" style={{ textTransform: 'uppercase' }}>
                  {community.heading || 'WUSHU COMMUNITY'}
                </h2>
                {community.paragraph1 && (
                  <p className="t-body-md text-muted" style={{ margin: 0 }}>
                    {community.paragraph1}
                  </p>
                )}
                {community.paragraph2 && (
                  <p className="t-body-md text-muted" style={{ margin: 0 }}>
                    {community.paragraph2}
                  </p>
                )}
              </div>

              {(community.pillars || []).length > 0 && (
                <ol
                  style={{
                    listStyle: 'none',
                    margin: 0,
                    padding: '16px 0 0',
                    borderTop: '1px solid var(--outline)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  {community.pillars.map((pillar, idx) => (
                    <li key={pillar} style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
                      <span className="t-label-sm text-highlight">0{idx + 1}</span>
                      <span className="t-body-md">{pillar}</span>
                    </li>
                  ))}
                </ol>
              )}
            </article>
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * Community testimonials and institutional affiliations network.
 */
export function AboutMissionFooter({
  vis,
  testimonials,
  rotatedTestimonials,
  onPrevTestimonial,
  onNextTestimonial,
  affiliations,
}) {
  return (
    <>
      {vis.aboutTestimonials !== false && (
        <section className="page-container section-py section-border-top">
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: 16,
              marginBottom: 32,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
                06 / TESTIMONIALS
              </span>
              <h2 className="t-headline-lg" style={{ textTransform: 'uppercase', marginTop: 6 }}>
                VOICES OF OUR COMMUNITY
              </h2>
              <p className="t-body-md text-muted" style={{ margin: '6px 0 0' }}>
                Hear what our Wushu athletes, parents, and coaches say about training with the Wushu
                Association of Angul.
              </p>
            </div>

            {testimonials.length > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn--circle"
                  aria-label="Previous testimonial"
                  onClick={onPrevTestimonial}
                >
                  <Icon name="chevron_left" size={18} />
                </button>
                <button
                  type="button"
                  className="btn btn--circle"
                  aria-label="Next testimonial"
                  onClick={onNextTestimonial}
                >
                  <Icon name="chevron_right" size={18} />
                </button>
              </div>
            )}
          </div>

          {rotatedTestimonials.length === 0 ? (
            <div className="surface-card" style={{ textAlign: 'center' }}>
              <p className="t-body-md text-muted" style={{ margin: 0 }}>
                No athlete or parent testimonials have been published yet.
              </p>
            </div>
          ) : (
            <div className="grid-3">
              {rotatedTestimonials.map((item) => (
                <article
                  key={item.id}
                  className="surface-card"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 16,
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div
                      className="text-highlight"
                      style={{ display: 'flex', gap: 4 }}
                      aria-label={`${item.rating || 5} out of 5 stars`}
                    >
                      {Array.from({ length: item.rating || 5 }).map((_, i) => (
                        <Icon key={i} name="star" size={16} />
                      ))}
                    </div>
                    <p className="t-body-md" style={{ margin: 0 }}>
                      “{item.quote}”
                    </p>
                  </div>
                  <p className="t-label-md text-muted" style={{ margin: 0 }}>
                    {item.author} — {item.role}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {vis.aboutAffiliations !== false && (
        <section className="page-container section-py section-border-top">
          <div style={{ marginBottom: 32 }}>
            <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
              07 / RECOGNITION AND AFFILIATIONS
            </span>
            <h2 className="t-headline-lg" style={{ textTransform: 'uppercase', marginTop: 6 }}>
              OUR ASSOCIATIONAL NETWORK
            </h2>
            <p className="t-body-md text-muted" style={{ margin: '6px 0 0' }}>
              We value the sporting relationships and institutional support that contribute to the
              promotion and development of Wushu.
            </p>
          </div>

          {affiliations.length === 0 ? (
            <div className="surface-card" style={{ textAlign: 'center' }}>
              <p className="t-body-md text-muted" style={{ margin: 0 }}>
                Official affiliations and institutional recognition details will appear here once
                verified.
              </p>
            </div>
          ) : (
            <div className="grid-4">
              {affiliations.map((aff) => {
                const Tag = aff.website?.startsWith('http') ? 'a' : 'div';
                return (
                  <Tag
                    key={aff.id}
                    href={Tag === 'a' ? aff.website : undefined}
                    target={Tag === 'a' ? '_blank' : undefined}
                    rel={Tag === 'a' ? 'noreferrer' : undefined}
                    className="surface-card"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textAlign: 'center',
                      gap: 16,
                    }}
                  >
                    {aff.logo && (
                      <div className="affiliation-logo-box">
                        <img
                          src={aff.logo}
                          alt={`${aff.name} Logo`}
                          width={64}
                          height={64}
                          loading="lazy"
                        />
                      </div>
                    )}
                    <span className="t-title-md">{aff.name}</span>
                  </Tag>
                );
              })}
            </div>
          )}
        </section>
      )}
    </>
  );
}
