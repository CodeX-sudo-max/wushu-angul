import { useState } from 'react';
import Icon from '../components/Icon.jsx';

const ARCHIVE_FILTERS = [
  { id: 'all', label: 'All Championships' },
  { id: 'International', label: 'International Championships' },
  { id: 'National', label: 'National Championships' },
  { id: 'State', label: 'State Championships' },
  { id: 'School', label: 'School Championships' },
];

const LEVEL_ICONS = {
  International: 'public',
  National: 'flag',
  State: 'emoji_events',
};

const LEVEL_SUBTITLES = {
  International: 'World & Asian Championships',
  National: 'Junior National & Federation Cup',
  State: 'Odisha State Wushu Championships',
};

function AchievementsPage({ data }) {
  const spotlight = data?.singletons?.achievementSpotlight || {};
  const archive = data?.collections?.achievements || [];
  const medalsByLevel = data?.collections?.medalsByLevel || [];
  const vis = data?.settings?.sectionVisibility || {};

  const [levelFilter, setLevelFilter] = useState('all');
  const [expandedRows, setExpandedRows] = useState({});
  const [collapsedLevels, setCollapsedLevels] = useState({});

  const visibleArchive =
    levelFilter === 'all' ? archive : archive.filter((item) => item.level === levelFilter);

  const totalSpotlightMedals =
    Number(spotlight.goldCount || 0) +
    Number(spotlight.silverCount || 0) +
    Number(spotlight.bronzeCount || 0);

  const hasSpotlight = Boolean(
    spotlight.headline ||
      spotlight.eventTitle ||
      totalSpotlightMedals > 0 ||
      (spotlight.medalists || []).length > 0,
  );

  return (
    <div className="curtain-page">
      {/* Section 1: Hero with Fixed Background Parallax */}
      <section className="parallax-hero parallax-hero--tall section-border-bottom">
        <div className="parallax-hero-bg" aria-hidden="true">
          <img
            src="/images/achievements_page_background.webp"
            alt="Wushu athletes competing in an indoor arena"
            className="hero-bg-img"
            width={1920}
            height={1080}
          />
          <div className="about-hero-overlay" />
        </div>

        <div
          className="page-container section-py parallax-hero-content"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          <div
            className="light-frost-card light-frost-card--light-only"
            style={{ maxWidth: 768, alignItems: 'center', gap: 14 }}
          >
            <span className="pill-badge">01 / WUSHU IN ANGUL • HONORING CHAMPIONS</span>
            <h1 className="t-display" style={{ textTransform: 'uppercase' }}>
              HARD WORK. DISCIPLINE.
              <br />
              <span className="text-highlight">VICTORY.</span>
            </h1>
            <p className="t-title-md" style={{ margin: 0, textTransform: 'uppercase' }}>
              CELEBRATING THE SPIRIT OF CHAMPIONS.
            </p>
            <p className="t-body-md text-muted" style={{ margin: 0, maxWidth: 640 }}>
              Every medal represents determination, dedication, and countless hours of practice. Exploring the achievements of Wushu athletes and celebrating milestones across Angul and Odisha.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12, paddingTop: 6 }}>
              <a href="#/achievements" onClick={(e) => { e.preventDefault(); document.getElementById('spotlight')?.scrollIntoView({ behavior: 'smooth' }); }} className="btn btn--primary">
                <span>Explore Achievements</span>
                <Icon name="arrow_forward" size={18} />
              </a>
              <a href="#/achievements" onClick={(e) => { e.preventDefault(); document.getElementById('archive')?.scrollIntoView({ behavior: 'smooth' }); }} className="btn btn--surface">
                <span>Championship Results</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Following Content Sections Slide Up Like a Curtain */}
      <div className="curtain-sections">
        {/* Championship Spotlight */}
      {vis.achievementsSpotlight !== false && (
        <section id="spotlight" className="page-container section-py">
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
              {spotlight.sectionTag || '02/ CHAMPIONSHIP SPOTLIGHT'}
            </span>
            {spotlight.headline && (
              <h2 className="t-headline-lg" style={{ textTransform: 'uppercase', marginTop: 6 }}>
                {spotlight.headline}
              </h2>
            )}
          </div>

          {!hasSpotlight ? (
            <div className="surface-card" style={{ textAlign: 'center', padding: 32 }}>
              <p className="t-body-md text-muted" style={{ margin: 0 }}>
                No featured championship spotlight has been published yet.
              </p>
            </div>
          ) : (
          <article className="surface-card surface-card--accent" style={{ padding: 28 }}>
            <div className="grid-12" style={{ alignItems: 'center' }}>
              <div className="col-span-5" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--outline)' }}>
                  <img
                    src={spotlight.photo || '/images/achievements_page_background.webp'}
                    alt={spotlight.photoCaption || spotlight.eventTitle}
                    width={1920}
                    height={1080}
                    loading="lazy"
                    style={{ width: '100%', height: 320, objectFit: 'cover' }}
                  />
                </div>
                <p className="t-label-md text-muted" style={{ margin: 0 }}>
                  {spotlight.photoCaption}
                </p>
              </div>

              <div className="col-span-7" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div>
                  <span className="t-headline-lg text-highlight tabular-nums" style={{ display: 'block' }}>
                    {totalSpotlightMedals} MEDALS
                  </span>
                  <span className="t-title-md" style={{ textTransform: 'uppercase' }}>
                    {spotlight.goldCount} GOLD, {spotlight.silverCount} SILVER AND {spotlight.bronzeCount} BRONZE
                  </span>
                </div>

                <div
                  className="grid-2"
                  style={{
                    borderRadius: 8,
                    background: 'var(--primary-container)',
                    border: '1px solid rgba(249, 104, 34, 0.35)',
                    padding: 16,
                    gap: 14,
                  }}
                >
                  <div style={{ gridColumn: '1 / -1' }}>
                    <span className="t-label-md text-highlight" style={{ display: 'block' }}>
                      Event:
                    </span>
                    <span className="t-body-md">{spotlight.eventTitle}</span>
                  </div>
                  <div>
                    <span className="t-label-md text-highlight" style={{ display: 'block' }}>
                      Date:
                    </span>
                    <span className="t-body-md tabular-nums">{spotlight.eventDates}</span>
                  </div>
                  <div>
                    <span className="t-label-md text-highlight" style={{ display: 'block' }}>
                      Venue:
                    </span>
                    <span className="t-body-md">{spotlight.venue}</span>
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <span className="t-label-md text-highlight" style={{ display: 'block' }}>
                      Organised by:
                    </span>
                    <span className="t-body-md">{spotlight.organisedBy}</span>
                  </div>
                </div>

                <div className="stats-grid-3">
                  <div
                    style={{
                      borderRadius: 8,
                      background: 'var(--primary-container)',
                      border: '1px solid rgba(249, 104, 34, 0.45)',
                      padding: '10px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <Icon name="military_tech" size={24} className="text-orange" />
                    <div>
                      <span className="t-title-lg tabular-nums" style={{ display: 'block' }}>
                        {spotlight.goldCount}
                      </span>
                      <span className="t-label-sm">GOLD</span>
                    </div>
                  </div>
                  <div
                    style={{
                      borderRadius: 8,
                      background: 'var(--surface-high)',
                      border: '1px solid var(--outline)',
                      padding: '10px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <Icon name="military_tech" size={24} className="text-muted" />
                    <div>
                      <span className="t-title-lg tabular-nums" style={{ display: 'block' }}>
                        {spotlight.silverCount}
                      </span>
                      <span className="t-label-sm text-muted">SILVER</span>
                    </div>
                  </div>
                  <div
                    style={{
                      borderRadius: 8,
                      background: 'var(--surface-low)',
                      border: '1px solid var(--outline)',
                      padding: '10px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <Icon name="military_tech" size={24} className="text-highlight" />
                    <div>
                      <span className="t-title-lg tabular-nums" style={{ display: 'block' }}>
                        {spotlight.bronzeCount}
                      </span>
                      <span className="t-label-sm text-muted">BRONZE</span>
                    </div>
                  </div>
                </div>

                <div
                  className="stats-grid-3"
                  style={{ paddingTop: 12, borderTop: '1px solid var(--outline)' }}
                >
                  {(spotlight.medalists || []).map((m) => (
                    <div key={m.name}>
                      <span className="t-label-md" style={{ display: 'block' }}>
                        {m.name}
                      </span>
                      <span className="t-label-md text-muted">{m.detail}</span>
                    </div>
                  ))}
                  <div>
                    {spotlight.contingent && (
                      <>
                        <span className="t-label-md text-highlight" style={{ display: 'block' }}>
                          Contingent:
                        </span>
                        <span className="t-label-md text-muted tabular-nums">{spotlight.contingent}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </article>
          )}
        </section>
      )}

      {/* Medals by Level */}
      {vis.achievementsMedalsByLevel !== false && (
        <section className="section-border-top" style={{ background: 'var(--surface-low)' }}>
          <div className="page-container section-py">
            <div style={{ textAlign: 'center', marginBottom: 32 }}>
              <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
                03 / CHAMPIONSHIP LEVELS
              </span>
              <h2 className="t-headline-lg" style={{ textTransform: 'uppercase', marginTop: 6 }}>
                MEDALS BY LEVEL
              </h2>
            </div>

            {archive.length === 0 ? (
              <div className="surface-card" style={{ textAlign: 'center', padding: 32 }}>
                <p className="t-body-md text-muted" style={{ margin: 0 }}>
                  Championship medal counts by level will appear here once verified competition results are added.
                </p>
              </div>
            ) : (
            <div className="grid-3" style={{ alignItems: 'start' }}>
              {medalsByLevel.map((lvl) => {
                const isCollapsed = Boolean(collapsedLevels[lvl.level]);
                return (
                  <article
                    key={lvl.level}
                    className="surface-card"
                    style={{ padding: 0, overflow: 'hidden' }}
                  >
                    <button
                      type="button"
                      aria-expanded={!isCollapsed}
                      onClick={() =>
                        setCollapsedLevels((prev) => ({ ...prev, [lvl.level]: !isCollapsed }))
                      }
                      style={{
                        width: '100%',
                        padding: '16px 20px',
                        background: 'var(--primary-container)',
                        border: 0,
                        borderBottom: isCollapsed ? 0 : '1px solid var(--outline)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                        <Icon name={LEVEL_ICONS[lvl.level] || 'emoji_events'} size={20} className="text-highlight" />
                        <span className="t-title-md" style={{ textTransform: 'uppercase' }}>
                          {lvl.level}
                        </span>
                      </span>
                      <Icon name={isCollapsed ? 'expand_more' : 'expand_less'} size={20} />
                    </button>

                    {!isCollapsed && (
                      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <div className="stats-grid-3" style={{ textAlign: 'center' }}>
                          <div>
                            <span className="t-label-md text-highlight" style={{ display: 'block' }}>
                              Gold
                            </span>
                            <span className="t-headline-md tabular-nums">{lvl.gold}</span>
                          </div>
                          <div>
                            <span className="t-label-md text-muted" style={{ display: 'block' }}>
                              Silver
                            </span>
                            <span className="t-headline-md tabular-nums">{lvl.silver}</span>
                          </div>
                          <div>
                            <span className="t-label-md text-highlight" style={{ display: 'block' }}>
                              Bronze
                            </span>
                            <span className="t-headline-md tabular-nums">{lvl.bronze}</span>
                          </div>
                        </div>

                        <p className="t-label-md text-muted" style={{ margin: 0, textAlign: 'center' }}>
                          {LEVEL_SUBTITLES[lvl.level]}
                        </p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
            )}
          </div>
        </section>
      )}

      {/* Championship Archive */}
      <section id="archive" className="page-container page-container--narrow-5xl section-py section-border-top">
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
            04/ CHAMPIONSHIP ARCHIVE
          </span>
          <h2 className="t-headline-lg" style={{ textTransform: 'uppercase', marginTop: 6 }}>
            RESULTS THAT TELL OUR STORY
          </h2>
        </div>

        {archive.length > 0 && (
          <div className="filter-pills" style={{ marginBottom: 28 }} role="tablist" aria-label="Filter championship results">
            {ARCHIVE_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setLevelFilter(f.id)}
                className={`filter-pill${levelFilter === f.id ? ' is-active' : ''}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        {visibleArchive.length === 0 ? (
          <div className="surface-card" style={{ textAlign: 'center', padding: 32 }}>
            <p className="t-body-md text-muted" style={{ margin: 0 }}>
              {archive.length === 0
                ? 'No championship archive entries have been published yet.'
                : 'No championship entries found for the selected category.'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {visibleArchive.map((row) => {
              const isOpen = Boolean(expandedRows[row.id]);
              return (
                <article key={row.id} className="surface-card" style={{ padding: 0, overflow: 'hidden' }}>
                  <div
                    style={{
                      padding: 20,
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 16,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, flex: 1, minWidth: 240 }}>
                      <span className="pill-badge tabular-nums">{row.year}</span>
                      <div>
                        <h3 className="t-title-md" style={{ textTransform: 'uppercase' }}>
                          {row.title}
                        </h3>
                        <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
                          {row.summary}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn btn--surface btn--sm"
                      aria-expanded={isOpen}
                      onClick={() =>
                        setExpandedRows((prev) => ({ ...prev, [row.id]: !isOpen }))
                      }
                    >
                      <span>{isOpen ? 'Hide Details' : 'View Details'}</span>
                      <Icon name={isOpen ? 'expand_less' : 'expand_more'} size={18} />
                    </button>
                  </div>

                  {isOpen && (
                    <div
                      style={{
                        padding: '16px 20px',
                        borderTop: '1px solid var(--outline-variant)',
                        background: 'var(--surface-low)',
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 24,
                      }}
                    >
                      {(row.details || []).map((d) => (
                        <div key={d.label}>
                          <span className="t-label-md text-highlight" style={{ display: 'block' }}>
                            {d.label}
                          </span>
                          <span className="t-body-md">{d.value}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
      </div>
    </div>
  );
}

export default AchievementsPage;
