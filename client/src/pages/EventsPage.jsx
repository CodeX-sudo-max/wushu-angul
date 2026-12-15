import { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';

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

const CATEGORIES = [
  { id: 'all', label: 'All Events' },
  { id: 'Upcoming', label: 'Upcoming' },
  { id: 'Past Events', label: 'Past Events' },
  { id: 'Seminars', label: 'Seminars' },
];

function pad2(n) {
  return n < 10 ? `0${n}` : String(n);
}

function EventsPage({ data }) {
  const allEvents = useMemo(() => data?.collections?.events || [], [data]);
  const showSpotlight = data?.settings?.sectionVisibility?.eventsSpotlight !== false;

  const [category, setCategory] = useState('all');
  const [viewYear, setViewYear] = useState(2025);
  const [viewMonth, setViewMonth] = useState(1); // Feb 2025 default from prototype
  const [selectedIso, setSelectedIso] = useState('2025-02-22');
  const [showSelectedDetails, setShowSelectedDetails] = useState(false);
  const [showSpotlightDetails, setShowSpotlightDetails] = useState(false);

  // Filter dropdown state
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftMode, setDraftMode] = useState('on');
  const [draftOnDate, setDraftOnDate] = useState('2025-02-22');
  const [draftFromDate, setDraftFromDate] = useState('2025-02-01');
  const [draftToDate, setDraftToDate] = useState('2025-03-31');
  const [draftYear, setDraftYear] = useState('2025');
  const [activeFilter, setActiveFilter] = useState({ mode: 'none', badge: '' });

  const filteredEvents = useMemo(() => {
    return allEvents.filter((ev) => {
      if (category !== 'all' && ev.category !== category) return false;
      if (activeFilter.mode === 'on' && activeFilter.onDate) {
        return ev.iso === activeFilter.onDate;
      }
      if (activeFilter.mode === 'range') {
        if (activeFilter.fromDate && ev.iso < activeFilter.fromDate) return false;
        if (activeFilter.toDate && ev.iso > activeFilter.toDate) return false;
      }
      if (activeFilter.mode === 'year' && activeFilter.year) {
        return ev.iso.startsWith(`${activeFilter.year}-`);
      }
      return true;
    });
  }, [allEvents, category, activeFilter]);

  const monthPrefix = `${viewYear}-${pad2(viewMonth + 1)}-`;
  const monthEventsMap = useMemo(() => {
    const map = {};
    filteredEvents.forEach((ev) => {
      if (ev.iso.startsWith(monthPrefix)) {
        map[parseInt(ev.iso.slice(8, 10), 10)] = ev;
      }
    });
    return map;
  }, [filteredEvents, monthPrefix]);

  const selectedEvent =
    filteredEvents.find((ev) => ev.iso === selectedIso) || filteredEvents[0] || null;

  const spotlightEvent =
    allEvents.find((ev) => ev.featuredSpotlight) || allEvents[0] || null;

  const startOffset = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  function stepMonth(delta) {
    let m = viewMonth + delta;
    let y = viewYear;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    setViewMonth(m);
    setViewYear(y);
    const prefix = `${y}-${pad2(m + 1)}-`;
    const first = filteredEvents.find((ev) => ev.iso.startsWith(prefix));
    if (first) setSelectedIso(first.iso);
  }

  function selectCategory(catId) {
    setCategory(catId);
    const list = allEvents.filter((ev) => catId === 'all' || ev.category === catId);
    if (list.length > 0) {
      const [yy, mm] = list[0].iso.split('-');
      setViewYear(parseInt(yy, 10));
      setViewMonth(parseInt(mm, 10) - 1);
      setSelectedIso(list[0].iso);
    }
  }

  function applyFilter() {
    let next = { mode: 'none', badge: '' };
    if (draftMode === 'on' && draftOnDate) {
      next = { mode: 'on', onDate: draftOnDate, badge: `On: ${draftOnDate}` };
    } else if (draftMode === 'range') {
      next = {
        mode: 'range',
        fromDate: draftFromDate,
        toDate: draftToDate,
        badge: `${draftFromDate || 'Start'} to ${draftToDate || 'End'}`,
      };
    } else if (draftMode === 'year' && draftYear) {
      next = { mode: 'year', year: draftYear.trim(), badge: `Year: ${draftYear.trim()}` };
    }
    setActiveFilter(next);

    const matched = allEvents.filter((ev) => {
      if (category !== 'all' && ev.category !== category) return false;
      if (next.mode === 'on') return ev.iso === next.onDate;
      if (next.mode === 'range') {
        if (next.fromDate && ev.iso < next.fromDate) return false;
        if (next.toDate && ev.iso > next.toDate) return false;
        return true;
      }
      if (next.mode === 'year') return ev.iso.startsWith(`${next.year}-`);
      return true;
    });

    if (matched.length > 0) {
      const [yy, mm] = matched[0].iso.split('-');
      setViewYear(parseInt(yy, 10));
      setViewMonth(parseInt(mm, 10) - 1);
      setSelectedIso(matched[0].iso);
    }
    setFilterOpen(false);
  }

  function resetFilter() {
    setActiveFilter({ mode: 'none', badge: '' });
    setViewYear(2025);
    setViewMonth(1);
    setSelectedIso('2025-02-22');
    setFilterOpen(false);
  }

  return (
    <div>
      {/* Section 1: Hero */}
      <section className="section-border-bottom" style={{ position: 'relative', overflow: 'hidden' }}>
        <img
          src="/images/chievements_page_background_image.png"
          alt=""
          className="hero-bg-img"
        />
        <div className="about-hero-overlay" aria-hidden="true" />

        <div
          className="page-container section-py"
          style={{
            position: 'relative',
            zIndex: 10,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          <div
            className="light-frost-card light-frost-card--light-only"
            style={{ maxWidth: 768, alignItems: 'center', gap: 16 }}
          >
            <span className="pill-badge">01 / EVENTS &amp; CHAMPIONSHIPS</span>
            <h1 className="t-display" style={{ textTransform: 'uppercase' }}>
              EVENTS &amp; <span className="text-highlight">TOURNAMENTS</span>
            </h1>
            <p className="t-body-lg" style={{ margin: 0, maxWidth: 640 }}>
              Explore upcoming championships, selection trials, and multi-category sub-events organized and represented by Wushu Association of Angul.
            </p>

            <div className="filter-pills" role="group" aria-label="Event category filters">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => selectCategory(cat.id)}
                  className={`filter-pill${category === cat.id ? ' is-active' : ''}`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Interactive Calendar & Selected Day Event */}
      <section className="page-container section-py section-border-bottom">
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
              02 / SCHEDULE &amp; CALENDAR
            </span>
            <h2 className="t-headline-lg" style={{ textTransform: 'uppercase', marginTop: 4 }}>
              EVENT CALENDAR
            </h2>
            <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
              Days marked in color have scheduled events. Click any highlighted day on the calendar to view that day&apos;s event.
            </p>
          </div>

          <div style={{ position: 'relative' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {activeFilter.badge && (
                <span className="pill-badge">
                  <span>{activeFilter.badge}</span>
                  <button
                    type="button"
                    aria-label="Clear date filter"
                    onClick={resetFilter}
                    style={{
                      background: 'transparent',
                      border: 0,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      padding: 0,
                    }}
                  >
                    <Icon name="close" size={14} />
                  </button>
                </span>
              )}

              <button
                type="button"
                className="btn btn--surface btn--sm"
                aria-expanded={filterOpen}
                onClick={() => setFilterOpen((v) => !v)}
              >
                <Icon name="tune" size={16} className="text-highlight" />
                <span>Filter</span>
                <Icon name="arrow_drop_down" size={18} />
              </button>
            </div>

            {filterOpen && (
              <div className="cal-dropdown">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingBottom: 10,
                    borderBottom: '1px solid var(--outline)',
                    marginBottom: 14,
                  }}
                >
                  <span className="t-title-md" style={{ textTransform: 'uppercase' }}>
                    Filter Calendar
                  </span>
                  <button
                    type="button"
                    aria-label="Close filter dropdown"
                    onClick={() => setFilterOpen(false)}
                    style={{ background: 'transparent', border: 0, cursor: 'pointer' }}
                  >
                    <Icon name="close" size={18} />
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 14 }}>
                  {[
                    { id: 'on', label: 'On Date' },
                    { id: 'range', label: 'From – To' },
                    { id: 'year', label: 'Year' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDraftMode(tab.id)}
                      className={`btn btn--xs ${draftMode === tab.id ? 'btn--primary' : 'btn--surface'}`}
                      style={{ textTransform: 'uppercase' }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {draftMode === 'on' && (
                  <div>
                    <label htmlFor="cal-on-date" className="field-label">
                      On Date
                    </label>
                    <input
                      id="cal-on-date"
                      type="date"
                      value={draftOnDate}
                      onChange={(e) => setDraftOnDate(e.target.value)}
                      className="field-input"
                    />
                  </div>
                )}

                {draftMode === 'range' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div>
                      <label htmlFor="cal-from-date" className="field-label">
                        From This Date
                      </label>
                      <input
                        id="cal-from-date"
                        type="date"
                        value={draftFromDate}
                        onChange={(e) => setDraftFromDate(e.target.value)}
                        className="field-input"
                      />
                    </div>
                    <div>
                      <label htmlFor="cal-to-date" className="field-label">
                        To This Date
                      </label>
                      <input
                        id="cal-to-date"
                        type="date"
                        value={draftToDate}
                        onChange={(e) => setDraftToDate(e.target.value)}
                        className="field-input"
                      />
                    </div>
                  </div>
                )}

                {draftMode === 'year' && (
                  <div>
                    <label htmlFor="cal-year-input" className="field-label">
                      Year
                    </label>
                    <input
                      id="cal-year-input"
                      type="number"
                      min="2020"
                      max="2035"
                      value={draftYear}
                      onChange={(e) => setDraftYear(e.target.value)}
                      className="field-input"
                    />
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: 8,
                    marginTop: 14,
                    paddingTop: 12,
                    borderTop: '1px solid var(--outline)',
                  }}
                >
                  <button type="button" className="btn btn--surface btn--xs" onClick={resetFilter}>
                    Reset
                  </button>
                  <button type="button" className="btn btn--primary btn--xs" onClick={applyFilter}>
                    Apply Filter
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="grid-12" style={{ alignItems: 'stretch' }}>
          {/* Monthly Calendar */}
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
                  onClick={() => stepMonth(-1)}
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
                  onClick={() => stepMonth(1)}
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
                      onClick={() => ev && setSelectedIso(ev.iso)}
                      aria-label={ev ? `View event on ${dayNum} ${MONTH_NAMES[viewMonth]}` : String(dayNum)}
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
              <span className="t-label-sm text-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{ width: 12, height: 12, borderRadius: 3, background: 'var(--primary)', display: 'inline-block' }}
                />
                Selected Event Day
              </span>
              <span className="t-label-sm text-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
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

          {/* Selected Day Event */}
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
                    src={selectedEvent.image || '/images/home_screen_background_image_light_theme.png'}
                    alt={selectedEvent.title}
                    style={{ width: '100%', height: 220, objectFit: 'cover' }}
                  />
                </div>

                <span className="pill-badge">{selectedEvent.dateLabel || selectedEvent.iso}</span>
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
                      <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--outline-variant)' }}>
                        <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
                          Sub-Events &amp; Divisions
                        </span>
                        <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                          {selectedEvent.subEvents.map((sub) => (
                            <li key={sub.title} className="t-body-md">
                              <strong>{sub.title}:</strong> <span className="text-muted">{sub.description}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => setShowSelectedDetails((v) => !v)}
                >
                  <span>{showSelectedDetails ? 'Hide Details' : 'View Details'}</span>
                  <Icon name="arrow_forward" size={18} />
                </button>
              </>
            ) : (
              <div>
                <span className="pill-badge">NO MATCHING EVENTS</span>
                <h3 className="t-headline-md" style={{ marginTop: 12 }}>
                  NO EVENTS FOUND FOR SELECTED FILTER
                </h3>
                <p className="t-body-md text-muted">
                  Adjust or reset the calendar filter to view scheduled events.
                </p>
              </div>
            )}
          </article>
        </div>
      </section>

      {/* Section 3: Spotlight Tournament */}
      {showSpotlight && spotlightEvent && (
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
                  src={spotlightEvent.image || '/images/home_screen_background_image_light_theme.png'}
                  alt={spotlightEvent.title}
                  style={{ width: '100%', height: 320, objectFit: 'cover' }}
                  loading="lazy"
                />
                <div
                  style={{
                    position: 'absolute',
                    insetInline: 0,
                    bottom: 0,
                    padding: 16,
                    background: 'linear-gradient(to top, rgba(15,16,20,0.92), rgba(15,16,20,0.45), transparent)',
                  }}
                >
                  <p className="t-title-md" style={{ margin: 0, color: '#fff', textTransform: 'uppercase' }}>
                    {spotlightEvent.title}
                  </p>
                </div>
              </div>

              <div
                className="col-span-6"
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 14 }}
              >
                <span className="pill-badge pill-badge--solid">
                  FEATURED EVENT - {spotlightEvent.dateLabel}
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
                    <p className="t-label-md text-highlight" style={{ margin: '0 0 4px', textTransform: 'uppercase' }}>
                      Event Highlights
                    </p>
                    <p className="t-body-md text-muted" style={{ margin: 0 }}>
                      {spotlightEvent.spotlightHighlights ||
                        'Official Taolu and Sanda weight divisions across Sub-Junior, Junior, and Senior categories.'}
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => setShowSpotlightDetails((v) => !v)}
                >
                  <span>{showSpotlightDetails ? 'Hide Event Details' : 'Read Event Details'}</span>
                  <Icon name="arrow_forward" size={18} />
                </button>
              </div>
            </div>
          </article>
        </section>
      )}
    </div>
  );
}

export default EventsPage;
