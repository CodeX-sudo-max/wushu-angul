import Icon from '../../components/Icon.jsx';
import { formatDisplayDate } from '../../utils/dateUtils.js';

/**
 * Spotlight card highlighting the nearest upcoming featured tournament.
 */
function EventSpotlight({ spotlightEvent, showSpotlightDetails, onToggleDetails }) {
  return (
    <section className="page-container section-py">
      <div style={{ textAlign: 'center', marginBottom: 36 }}>
        <span className="pill-badge">03 / FEATURED EVENT</span>
        <h2 className="t-headline-lg" style={{ textTransform: 'uppercase', marginTop: 10 }}>
          SPOTLIGHT TOURNAMENT
        </h2>
      </div>

      <article className="surface-card surface-card--accent" style={{ padding: 28 }}>
        <div className="grid-12" style={{ alignItems: 'center' }}>
          <div
            className="col-span-6"
            style={{
              position: 'relative',
              borderRadius: 8,
              overflow: 'hidden',
              border: '1px solid var(--outline)',
            }}
          >
            <img
              src={spotlightEvent.image || '/images/home_screen_background_image_light_theme.webp'}
              alt={spotlightEvent.title}
              width={1600}
              height={900}
              style={{ width: '100%', height: 320, objectFit: 'cover' }}
              loading="lazy"
            />
            <div
              style={{
                position: 'absolute',
                insetInline: 0,
                bottom: 0,
                padding: 16,
                background:
                  'linear-gradient(to top, rgba(15,16,20,0.92), rgba(15,16,20,0.45), transparent)',
              }}
            >
              <p
                className="t-title-md"
                style={{ margin: 0, color: '#fff', textTransform: 'uppercase' }}
              >
                {spotlightEvent.title}
              </p>
            </div>
          </div>

          <div
            className="col-span-6"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 14 }}
          >
            <span className="pill-badge pill-badge--solid">
              FEATURED EVENT -{' '}
              {spotlightEvent.iso
                ? formatDisplayDate(spotlightEvent.iso)
                : spotlightEvent.dateLabel}
            </span>
            <h3 className="t-headline-md" style={{ textTransform: 'uppercase' }}>
              {spotlightEvent.title}
            </h3>
            <p className="t-label-lg text-muted" style={{ margin: 0 }}>
              {spotlightEvent.venue}
            </p>
            <p className="t-body-md text-muted" style={{ margin: 0 }}>
              {spotlightEvent.description}
            </p>

            {showSpotlightDetails && (
              <div
                style={{
                  width: '100%',
                  borderRadius: 8,
                  background: 'var(--surface-low)',
                  border: '1px solid var(--outline)',
                  padding: 16,
                }}
              >
                <p
                  className="t-label-md text-highlight"
                  style={{ margin: '0 0 4px', textTransform: 'uppercase' }}
                >
                  Event Highlights
                </p>
                <p className="t-body-md text-muted" style={{ margin: 0 }}>
                  {spotlightEvent.spotlightHighlights ||
                    'Official Taolu and Sanda weight divisions across Sub-Junior, Junior, and Senior categories.'}
                </p>
              </div>
            )}

            <button type="button" className="btn btn--primary" onClick={onToggleDetails}>
              <span>{showSpotlightDetails ? 'Hide Event Details' : 'Read Event Details'}</span>
              <Icon name="arrow_forward" size={18} />
            </button>
          </div>
        </div>
      </article>
    </section>
  );
}

export default EventSpotlight;
