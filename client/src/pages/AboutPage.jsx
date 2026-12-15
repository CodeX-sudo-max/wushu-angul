import { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';

function AboutPage({ data }) {
  const [timelineExpanded, setTimelineExpanded] = useState(false);
  const [timelineProgress, setTimelineProgress] = useState(40);
  const [testimonialOffset, setTestimonialOffset] = useState(0);
  const timelineRef = useRef(null);

  const hero = data?.singletons?.aboutHero || {};
  const community = data?.singletons?.aboutCommunity || {};
  const milestones = data?.collections?.historyMilestones || [];
  const members = data?.collections?.leadershipMembers || [];
  const testimonials = data?.collections?.testimonials || [];
  const affiliations = data?.collections?.affiliations || [];
  const vis = data?.settings?.sectionVisibility || {};

  const tier1 = members.filter((m) => m.tier === 'Tier 1');
  const tier2 = members.filter((m) => m.tier === 'Tier 2');
  const tier3 = members.filter((m) => m.tier === 'Tier 3');

  const initialMilestones = milestones.slice(0, 2);
  const extraMilestones = milestones.slice(2);

  useEffect(() => {
    function onScroll() {
      const el = timelineRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const trigger = window.innerHeight * 0.65;
      const pct = Math.min(
        100,
        Math.max(15, Math.round(((trigger - rect.top) / Math.max(1, rect.height - 64)) * 100)),
      );
      setTimelineProgress(pct);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [timelineExpanded]);

  const rotatedTestimonials =
    testimonials.length > 0
      ? testimonials.map((_, idx) => testimonials[(idx + testimonialOffset) % testimonials.length]).slice(0, 3)
      : [];

  return (
    <div className="curtain-page">
      {/* Pinned Hero Background */}
      <div className="curtain-bg-sticky" aria-hidden="true">
        <img
          src={hero.heroBgImage || '/images/about_us_background_image_first_page.webp'}
          alt=""
          className="hero-bg-img"
        />
        <div className="about-hero-overlay" />
      </div>

      {/* Section 1: About Hero */}
      <div className="about-hero-wrap curtain-hero-foreground section-border-bottom">
        <section className="page-container section-py" style={{ position: 'relative', zIndex: 10 }}>
          <div className="grid-12" style={{ alignItems: 'center' }}>
            <div className="col-span-7" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div className="light-frost-card light-frost-card--light-only" style={{ gap: 16 }}>
                <div>
                  <span className="pill-badge">{hero.badge || 'ANGUL WUSHU ASSOCIATION'}</span>
                </div>
                <h1 className="t-display" style={{ textTransform: 'uppercase' }}>
                  {hero.headingLine1 || 'MORE THAN A MARTIAL ART.'}
                  <br />
                  {hero.headingLine2 || 'A LEGACY OF DISCIPLINE'}
                  <br />
                  {hero.headingHighlightPrefix || 'AND'}{' '}
                  <span className="text-highlight">{hero.headingHighlight || 'EXCELLENCE.'}</span>
                </h1>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: '62ch' }}>
                  <p className="t-body-lg" style={{ margin: 0 }}>
                    {hero.paragraph1}
                  </p>
                  <p className="t-body-lg" style={{ margin: 0 }}>
                    {hero.paragraph2}
                  </p>
                </div>
              </div>

              {vis.aboutStats !== false && (
                <div className="stats-grid-3">
                  {(hero.stats || []).map((stat) => (
                    <div className="stat-card" key={stat.label}>
                      <span
                        className="t-headline-lg text-highlight tabular-nums"
                        style={{ fontWeight: 800 }}
                      >
                        {stat.value}
                      </span>
                      <span className="t-label-sm text-muted" style={{ textTransform: 'uppercase' }}>
                        {stat.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="col-span-5" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                style={{
                  borderRadius: 16,
                  overflow: 'hidden',
                  border: '1px solid var(--outline)',
                  background: 'var(--surface-container)',
                }}
              >
                <img
                  src={hero.featurePhoto || '/images/home_screen_background_image_light_theme.png'}
                  alt="Wushu athlete practicing broadsword form"
                  style={{ width: '100%', height: 384, objectFit: 'cover' }}
                />
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 12px',
                  borderRadius: 8,
                  background: 'var(--surface-85)',
                  border: '1px solid var(--outline)',
                }}
              >
                <span className="t-label-sm text-muted" style={{ textTransform: 'uppercase' }}>
                  {hero.featureCaption || '01 / WUSHU FORM PRACTICE'}
                </span>
                <span
                  aria-hidden="true"
                  style={{ width: 10, height: 10, borderRadius: 9999, background: 'var(--brand-orange)' }}
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Following Content Sections Slide Up Like a Curtain */}
      <div className="curtain-sections">
        {/* Section 2: Building a Stronger Wushu Community */}
      {vis.aboutCommunity !== false && (
        <section className="page-container section-py section-border-top">
          <div className="grid-12" style={{ alignItems: 'stretch' }}>
            <div className="col-span-7" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span className="t-label-sm text-muted" style={{ textTransform: 'uppercase' }}>
                {community.caption || '02 / WUSHU COMMUNITY IN ODISHA'}
              </span>
              <div
                style={{
                  borderRadius: 12,
                  overflow: 'hidden',
                  border: '1px solid var(--outline)',
                  flex: 1,
                }}
              >
                <img
                  src={community.image || '/images/about_us_light_theme_leadership_section_background_image.webp'}
                  alt="Angul Wushu Association athletes and coaches"
                  style={{ width: '100%', height: '100%', minHeight: 320, objectFit: 'cover' }}
                  loading="lazy"
                />
              </div>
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
                    {community.heading || 'BUILDING A STRONGER WUSHU COMMUNITY'}
                  </h2>
                  <p className="t-body-md text-muted" style={{ margin: 0 }}>
                    {community.paragraph1}
                  </p>
                  <p className="t-body-md text-muted" style={{ margin: 0 }}>
                    {community.paragraph2}
                  </p>
                </div>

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
                  {(community.pillars || []).map((pillar, idx) => (
                    <li key={pillar} style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
                      <span className="t-label-sm text-highlight">0{idx + 1}</span>
                      <span className="t-body-md">{pillar}</span>
                    </li>
                  ))}
                </ol>
              </article>
            </div>
          </div>
        </section>
      )}

      {/* Section 3: Our History & Journey */}
      {vis.aboutHistory !== false && (
        <section className="section-border-top" style={{ position: 'relative', overflow: 'hidden' }}>
          <img
            src="/images/about_us_background_image_first_page.webp"
            alt=""
            className="hero-bg-img"
            loading="lazy"
          />
          <div className="about-hero-overlay" aria-hidden="true" />

          <div className="page-container section-py" style={{ position: 'relative', zIndex: 10 }}>
            <div className="grid-12" style={{ alignItems: 'start' }}>
              <div className="col-span-6" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div>
                  <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
                    04 / OUR HISTORY
                  </span>
                  <h2 className="t-headline-lg" style={{ textTransform: 'uppercase', marginTop: 6 }}>
                    OUR JOURNEY THROUGH THE YEARS
                  </h2>
                  <p className="t-body-md" style={{ margin: '8px 0 0' }}>
                    Every sporting organisation has a journey shaped by dedication, perseverance and a shared passion for excellence.
                  </p>
                </div>

                <div className="timeline-card">
                  <p className="t-body-md" style={{ margin: 0 }}>
                    From humble grassroots training to hosting state tournaments and producing national athletes, the Wushu Association of Angul has built a legacy of discipline across Angul and Talcher.
                  </p>
                </div>

                <div ref={timelineRef} className="timeline-wrap">
                  <div className="timeline-track" aria-hidden="true">
                    <div className="timeline-fill" style={{ height: `${timelineProgress}%` }} />
                  </div>

                  {initialMilestones.map((item, idx) => (
                    <article key={item.id} className="timeline-card">
                      <span className={`timeline-dot${idx === 0 ? ' is-active' : ''}`} aria-hidden="true" />
                      <h3 className="t-title-md">{item.title}</h3>
                      {item.subLabel && (
                        <span className="t-label-sm text-highlight" style={{ display: 'block', marginTop: 4 }}>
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
                          <span className="t-label-sm text-highlight" style={{ display: 'block', marginTop: 4 }}>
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
                      onClick={() => setTimelineExpanded((v) => !v)}
                    >
                      <span>{timelineExpanded ? 'HIDE TIMELINE' : 'VIEW FULL TIMELINE'}</span>
                      <Icon name="arrow_forward" size={18} />
                    </button>
                  )}
                </div>
              </div>

              <div className="col-span-6" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <span className="t-label-sm" style={{ textTransform: 'uppercase' }}>
                    03 / ASMITA KHELO INDIA — ANGUL
                  </span>
                  <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid var(--outline)' }}>
                    <img
                      src="/images/chievements_page_background_image.png"
                      alt="Female Sanda Wushu athletes competing at ASMITA Khelo India Angul"
                      style={{ width: '100%', height: 256, objectFit: 'cover' }}
                      loading="lazy"
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <span className="t-label-sm" style={{ textTransform: 'uppercase' }}>
                    04 / GRASSROOTS TRAINING — TALCHER &amp; ANGUL
                  </span>
                  <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid var(--outline)' }}>
                    <img
                      src="/images/home_screen_background_image_dark_theme.png"
                      alt="Young Wushu athletes practicing forms in Talcher and Angul"
                      style={{ width: '100%', height: 256, objectFit: 'cover' }}
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Section 4: Leadership Org Chart */}
      {vis.aboutLeadership !== false && (
        <section className="section-border-top" style={{ position: 'relative', overflow: 'hidden' }}>
          <img
            src="/images/about_us_light_theme_leadership_section_background_image.webp"
            alt=""
            className="hero-bg-img"
            loading="lazy"
          />
          <div className="about-hero-overlay" aria-hidden="true" />

          <div className="page-container section-py" style={{ position: 'relative', zIndex: 10 }}>
            <div style={{ marginBottom: 40 }}>
              <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
                05 / LEADERSHIP
              </span>
              <h2 className="t-headline-lg" style={{ marginTop: 6 }}>
                Meet the <span className="text-highlight">Association.</span>
              </h2>
              <p className="t-body-md" style={{ margin: '6px 0 0' }}>
                The dedicated team working together to promote and develop Wushu across Angul
              </p>
            </div>

            <div className="org-chart">
              {tier1.length > 0 && (
                <div className="org-tier-1">
                  {tier1.map((member) => (
                    <article key={member.id} className="org-card">
                      <div className="avatar-circle">
                        {member.photo ? (
                          <img src={member.photo} alt={member.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <Icon name="person" size={24} />
                        )}
                      </div>
                      <div>
                        <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
                          {member.designation}
                        </span>
                        <h3 className="t-title-md">{member.name}</h3>
                        <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
                          {member.bio}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {tier2.length > 0 && (
                <>
                  <div className="org-connector org-connector--2" aria-hidden="true">
                    <div className="org-stem" />
                    <div className="org-bar" />
                    <div className="org-branches">
                      <div className="org-stem" />
                      <div className="org-stem" />
                    </div>
                  </div>
                  <div className="org-tier-2">
                    {tier2.map((member) => (
                      <article key={member.id} className="org-card">
                        <div className="avatar-circle">
                          {member.photo ? (
                            <img src={member.photo} alt={member.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <Icon name="person" size={24} />
                          )}
                        </div>
                        <div>
                          <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
                            {member.designation}
                          </span>
                          <h3 className="t-title-md">{member.name}</h3>
                          <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
                            {member.bio}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}

              {tier3.length > 0 && (
                <>
                  <div className="org-connector org-connector--3" aria-hidden="true">
                    <div className="org-stem" />
                    <div className="org-bar" />
                    <div className="org-branches">
                      <div className="org-stem" />
                      <div className="org-stem" />
                      <div className="org-stem" />
                    </div>
                  </div>
                  <div className="org-tier-3">
                    {tier3.map((member) => (
                      <article key={member.id} className="org-card">
                        <div className="avatar-circle">
                          {member.photo ? (
                            <img src={member.photo} alt={member.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <Icon name="person" size={24} />
                          )}
                        </div>
                        <div>
                          <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
                            {member.designation}
                          </span>
                          <h3 className="t-title-md">{member.name}</h3>
                          <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
                            {member.bio}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Section 5: Testimonials */}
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
                Hear what our Wushu athletes, parents, and coaches say about training with the Wushu Association of Angul.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="btn btn--circle"
                aria-label="Previous testimonial"
                onClick={() =>
                  setTestimonialOffset((prev) =>
                    testimonials.length ? (prev - 1 + testimonials.length) % testimonials.length : 0,
                  )
                }
              >
                <Icon name="chevron_left" size={18} />
              </button>
              <button
                type="button"
                className="btn btn--circle"
                aria-label="Next testimonial"
                onClick={() =>
                  setTestimonialOffset((prev) =>
                    testimonials.length ? (prev + 1) % testimonials.length : 0,
                  )
                }
              >
                <Icon name="chevron_right" size={18} />
              </button>
            </div>
          </div>

          <div className="grid-3">
            {rotatedTestimonials.map((item) => (
              <article
                key={item.id}
                className="surface-card"
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}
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
        </section>
      )}

      {/* Section 6: Recognition and Affiliations */}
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
              We value the sporting relationships and institutional support that contribute to the promotion and development of Wushu.
            </p>
          </div>

          <div className="grid-4">
            {affiliations.map((aff) => (
              <a
                key={aff.id}
                href={aff.website || '#affiliations'}
                target={aff.website?.startsWith('http') ? '_blank' : undefined}
                rel={aff.website?.startsWith('http') ? 'noreferrer' : undefined}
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
                <div className="affiliation-logo-box">
                  <img src={aff.logo} alt={`${aff.name} Logo`} loading="lazy" />
                </div>
                <span className="t-title-md">{aff.name}</span>
              </a>
            ))}
          </div>
        </section>
      )}
      </div>
    </div>
  );
}

export default AboutPage;
