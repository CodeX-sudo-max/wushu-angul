import Icon from '../../components/Icon.jsx';
import { formatDisplayDate } from '../../utils/dateUtils.js';

/**
 * Championship spotlight banner with medal breakdown and featured medalists.
 */
function AchievementHighlights({ spotlight, totalSpotlightMedals, hasSpotlight }) {
  return (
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
            <div
              className="col-span-5"
              style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
            >
              <div
                style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--outline)' }}
              >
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

            <div
              className="col-span-7"
              style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
            >
              <div>
                <span
                  className="t-headline-lg text-highlight tabular-nums"
                  style={{ display: 'block' }}
                >
                  {totalSpotlightMedals} MEDALS
                </span>
                <span className="t-title-md" style={{ textTransform: 'uppercase' }}>
                  {spotlight.goldCount} GOLD, {spotlight.silverCount} SILVER AND{' '}
                  {spotlight.bronzeCount} BRONZE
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
                  <span className="t-body-md tabular-nums">
                    {formatDisplayDate(spotlight.eventDates)}
                  </span>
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
                {(spotlight.medalists || []).map((m, idx) => (
                  <div key={m.name || idx}>
                    <span className="t-label-md" style={{ display: 'block' }}>
                      {m.name}
                    </span>
                    <span className="t-label-md text-muted">
                      {[m.medal, m.event].filter(Boolean).join(' • ')}
                    </span>
                  </div>
                ))}
                <div>
                  {spotlight.contingent && (
                    <>
                      <span className="t-label-md text-highlight" style={{ display: 'block' }}>
                        Contingent:
                      </span>
                      <span className="t-label-md text-muted tabular-nums">
                        {spotlight.contingent}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </article>
      )}
    </section>
  );
}

export default AchievementHighlights;
