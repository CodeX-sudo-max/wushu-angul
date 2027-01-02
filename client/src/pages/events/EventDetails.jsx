import Icon from '../../components/Icon.jsx';
import { formatDisplayDate } from '../../utils/dateUtils.js';
import { getEventStatus, getEventType } from '../../utils/eventUtils.js';

/**
 * Selected day event panel with status/type badges and expandable sub-events.
 */
function EventDetails({
  selectedEvent,
  todayIso,
  showSelectedDetails,
  onToggleSelectedDetails,
  activeFilter,
  category,
  filteredEventsCount,
  nextUpcomingEvent,
  onJumpToUpcoming,
}) {
  return (
    <article
      className="col-span-7 surface-card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: 16,
      }}
    >
      {selectedEvent ? (
        <>
          <div
            style={{
              width: '100%',
              borderRadius: 8,
              overflow: 'hidden',
              border: '1px solid var(--outline)',
            }}
          >
            <img
              src={selectedEvent.image || '/images/home_screen_background_image_light_theme.webp'}
              alt={selectedEvent.title}
              width={1600}
              height={900}
              loading="lazy"
              style={{ width: '100%', height: 220, objectFit: 'cover' }}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <span className="pill-badge">
              {selectedEvent.iso ? formatDisplayDate(selectedEvent.iso) : selectedEvent.dateLabel}
            </span>
            <span className="pill-badge pill-badge--solid">
              {getEventStatus(selectedEvent, todayIso) === 'upcoming' ? 'Upcoming' : 'Past'}
            </span>
            {getEventType(selectedEvent) && (
              <span className="pill-badge">{getEventType(selectedEvent)}</span>
            )}
          </div>
          <h3 className="t-headline-md" style={{ textTransform: 'uppercase' }}>
            {selectedEvent.title}
          </h3>

          {showSelectedDetails && (
            <div
              style={{
                width: '100%',
                borderRadius: 8,
                background: 'var(--surface-low)',
                border: '1px solid var(--outline)',
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <p className="t-label-md text-highlight" style={{ margin: 0 }}>
                {selectedEvent.venue} {selectedEvent.time ? `• ${selectedEvent.time}` : ''}
              </p>
              <p className="t-body-md text-muted" style={{ margin: 0 }}>
                {selectedEvent.description}
              </p>
              {Array.isArray(selectedEvent.subEvents) && selectedEvent.subEvents.length > 0 && (
                <div
                  style={{
                    marginTop: 8,
                    paddingTop: 8,
                    borderTop: '1px solid var(--outline-variant)',
                  }}
                >
                  <span
                    className="t-label-sm text-highlight"
                    style={{ textTransform: 'uppercase' }}
                  >
                    Sub-Events &amp; Divisions
                  </span>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                    {selectedEvent.subEvents.map((sub, idx) => (
                      <li key={sub.title || idx} className="t-body-md">
                        <strong>{sub.title}</strong>
                        {(sub.time || sub.venue) && (
                          <span className="text-muted">
                            {' — '}
                            {[sub.time, sub.venue].filter(Boolean).join(' • ')}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <button type="button" className="btn btn--primary" onClick={onToggleSelectedDetails}>
            <span>{showSelectedDetails ? 'Hide Details' : 'View Details'}</span>
            <Icon name="arrow_forward" size={18} />
          </button>
        </>
      ) : (
        <div>
          <span className="pill-badge">
            {activeFilter.mode !== 'none' || category !== 'all' ? 'NO MATCHING EVENTS' : 'TODAY'}
          </span>
          <h3 className="t-headline-md" style={{ marginTop: 12 }}>
            {filteredEventsCount === 0
              ? 'NO EVENTS FOUND FOR SELECTED FILTER'
              : 'NO EVENT SCHEDULED ON SELECTED DATE'}
          </h3>
          <p className="t-body-md text-muted">
            {filteredEventsCount === 0
              ? 'Adjust or reset the calendar filter to view scheduled events.'
              : 'Select a highlighted day on the calendar to view event details.'}
          </p>
          {nextUpcomingEvent && (
            <button type="button" className="btn btn--surface btn--sm" onClick={onJumpToUpcoming}>
              <span>Jump to Next Upcoming Event</span>
              <Icon name="arrow_forward" size={16} />
            </button>
          )}
        </div>
      )}
    </article>
  );
}

export default EventDetails;
