import Icon from '../../components/Icon.jsx';
import { pad2 } from '../../utils/eventUtils.js';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * Interactive monthly event calendar with marked/selected day indicators.
 */
function EventCalendar({
  viewYear,
  viewMonth,
  monthEventsMap,
  selectedEvent,
  startOffset,
  daysInMonth,
  monthPrefix,
  onStepMonth,
  onSelectIso,
}) {
  return (
    <div
      className="col-span-5 surface-card"
      style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}
    >
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 20,
          }}
        >
          <button
            type="button"
            className="btn btn--icon"
            aria-label="Previous month"
            onClick={() => onStepMonth(-1)}
          >
            <Icon name="chevron_left" size={18} />
          </button>
          <h3 className="t-title-lg" style={{ textTransform: 'uppercase' }}>
            {MONTH_NAMES[viewMonth]} {viewYear}
          </h3>
          <button
            type="button"
            className="btn btn--icon"
            aria-label="Next month"
            onClick={() => onStepMonth(1)}
          >
            <Icon name="chevron_right" size={18} />
          </button>
        </div>

        <div className="cal-grid" style={{ textAlign: 'center', marginBottom: 8 }}>
          {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((d) => (
            <span key={d} className="t-label-sm text-muted" style={{ padding: '4px 0' }}>
              {d}
            </span>
          ))}
        </div>

        <div className="cal-grid">
          {Array.from({ length: startOffset }).map((_, i) => (
            <div key={`empty-${i}`} style={{ height: 40 }} />
          ))}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const ev = monthEventsMap[dayNum];
            const iso = `${monthPrefix}${pad2(dayNum)}`;
            const isSelected = Boolean(ev && selectedEvent && ev.iso === selectedEvent.iso);
            return (
              <button
                key={iso}
                type="button"
                disabled={!ev}
                onClick={() => ev && onSelectIso(ev.iso)}
                aria-label={
                  ev ? `View event on ${dayNum} ${MONTH_NAMES[viewMonth]}` : String(dayNum)
                }
                className={`cal-day-btn${ev ? ' has-event' : ''}${isSelected ? ' is-selected' : ''}`}
              >
                {dayNum}
              </button>
            );
          })}
        </div>
      </div>

      <div
        style={{
          paddingTop: 16,
          borderTop: '1px solid var(--outline)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <span
          className="t-label-sm text-muted"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
        >
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: 3,
              background: 'var(--primary)',
              display: 'inline-block',
            }}
          />
          Selected Event Day
        </span>
        <span
          className="t-label-sm text-muted"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
        >
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: 3,
              background: 'var(--primary-container)',
              border: '1px solid var(--brand-orange)',
              display: 'inline-block',
            }}
          />
          Marked Event Day
        </span>
      </div>
    </div>
  );
}

export default EventCalendar;
