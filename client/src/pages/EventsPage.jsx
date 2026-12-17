import { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import {
  findLatestPastEvent,
  findNextUpcomingEvent,
  findSpotlightEvent,
  getEventStatus,
  getEventType,
  getMonthBoundsIso,
  getTodayLocalIso,
  matchesEventFilter,
  pad2,
} from '../utils/eventUtils.js';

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

function EventsPage({ data }) {
  const allEvents = useMemo(() => data?.collections?.events || [], [data]);
  const showSpotlight = data?.settings?.sectionVisibility?.eventsSpotlight !== false;

  const [now] = useState(() => new Date());
  const todayIso = getTodayLocalIso(now);
  const currentMonthBounds = getMonthBoundsIso(now);
  const nextUpcomingEvent = useMemo(
    () => findNextUpcomingEvent(allEvents, todayIso),
    [allEvents, todayIso],
  );

  const [category, setCategory] = useState('all');
  const [viewYear, setViewYear] = useState(currentMonthBounds.year);
  const [viewMonth, setViewMonth] = useState(currentMonthBounds.monthIndex);
  const [selectedIso, setSelectedIso] = useState(() => nextUpcomingEvent?.iso || todayIso);
  const [showSelectedDetails, setShowSelectedDetails] = useState(false);
  const [showSpotlightDetails, setShowSpotlightDetails] = useState(false);

  // Filter dropdown state
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftMode, setDraftMode] = useState('on');
  const [draftOnDate, setDraftOnDate] = useState(todayIso);
  const [draftFromDate, setDraftFromDate] = useState(currentMonthBounds.firstIso);
  const [draftToDate, setDraftToDate] = useState(currentMonthBounds.lastIso);
  const [draftYear, setDraftYear] = useState(String(currentMonthBounds.year));
  const [activeFilter, setActiveFilter] = useState({ mode: 'none', badge: '' });

  const filteredEvents = useMemo(
    () => allEvents.filter((ev) => matchesEventFilter(ev, { category, activeFilter }, todayIso)),
    [allEvents, category, activeFilter, todayIso],
  );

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

  const selectedEvent = filteredEvents.find((ev) => ev.iso === selectedIso) || null;

  const spotlightEvent = useMemo(
    () => findSpotlightEvent(allEvents, todayIso),
    [allEvents, todayIso],
  );

  const startOffset = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  function jumpToIso(iso) {
    if (!iso) return;
    const [yy, mm] = iso.split('-');
    setViewYear(parseInt(yy, 10));
    setViewMonth(parseInt(mm, 10) - 1);
    setSelectedIso(iso);
  }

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
    const first = [...filteredEvents]
      .filter((ev) => ev.iso.startsWith(prefix))
      .sort((a, b) => a.iso.localeCompare(b.iso))[0];
    if (first) setSelectedIso(first.iso);
  }

  function selectCategory(catId) {
    setCategory(catId);
    const list = allEvents.filter((ev) => matchesEventFilter(ev, { category: catId }, todayIso));
    const preferred =
      catId === 'Past Events'
        ? findLatestPastEvent(list, todayIso)
        : findNextUpcomingEvent(list, todayIso) || findLatestPastEvent(list, todayIso);
    if (preferred) {
      jumpToIso(preferred.iso);
    } else {
      const resetNow = new Date();
      setViewYear(resetNow.getFullYear());
      setViewMonth(resetNow.getMonth());
      setSelectedIso(getTodayLocalIso(resetNow));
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

    const matched = allEvents.filter((ev) =>
      matchesEventFilter(ev, { category, activeFilter: next }, todayIso),
    );
    const preferred = findNextUpcomingEvent(matched, todayIso) || matched[0];
    if (preferred) {
      jumpToIso(preferred.iso);
    }
    setFilterOpen(false);
  }

  function resetFilter() {
    const resetNow = new Date();
    const resetTodayIso = getTodayLocalIso(resetNow);
    const bounds = getMonthBoundsIso(resetNow);
    setActiveFilter({ mode: 'none', badge: '' });
    setViewYear(bounds.year);
    setViewMonth(bounds.monthIndex);
    setSelectedIso(resetTodayIso);
    setDraftOnDate(resetTodayIso);
    setDraftFromDate(bounds.firstIso);
    setDraftToDate(bounds.lastIso);
    setDraftYear(String(bounds.year));
    setFilterOpen(false);
  }

  return (
    <div className="curtain-page">
      {/* Section 1: Hero with Fixed Background Parallax */}
      <section className="parallax-hero parallax-hero--tall section-border-bottom">
        <div className="parallax-hero-bg" aria-hidden="true">
          <img
            src="/images/events_page_background.webp"
            alt=""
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

      {/* Following Content Sections Slide Up Like a Curtain */}
      <div className="curtain-sections">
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

          {allEvents.length > 0 && (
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
          )}
        </div>

        {allEvents.length === 0 ? (
          <div className="surface-card" style={{ textAlign: 'center', padding: 32 }}>
            <h3 className="t-headline-md" style={{ textTransform: 'uppercase' }}>
              NO EVENTS SCHEDULED YET
            </h3>
            <p className="t-body-md text-muted" style={{ margin: '8px 0 0' }}>
              No tournaments, selection trials, or seminars have been published yet. Check back soon for upcoming schedules.
            </p>
          </div>
        ) : (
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
                    src={selectedEvent.image || '/images/home_screen_background_image_light_theme.webp'}
                    alt={selectedEvent.title}
                    width={1600}
                    height={900}
                    loading="lazy"
                    style={{ width: '100%', height: 220, objectFit: 'cover' }}
                  />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <span className="pill-badge">{selectedEvent.dateLabel || selectedEvent.iso}</span>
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
                <span className="pill-badge">
                  {activeFilter.mode !== 'none' || category !== 'all' ? 'NO MATCHING EVENTS' : 'TODAY'}
                </span>
                <h3 className="t-headline-md" style={{ marginTop: 12 }}>
                  {filteredEvents.length === 0
                    ? 'NO EVENTS FOUND FOR SELECTED FILTER'
                    : 'NO EVENT SCHEDULED ON SELECTED DATE'}
                </h3>
                <p className="t-body-md text-muted">
                  {filteredEvents.length === 0
                    ? 'Adjust or reset the calendar filter to view scheduled events.'
                    : 'Select a highlighted day on the calendar to view event details.'}
                </p>
                {nextUpcomingEvent && (
                  <button
                    type="button"
                    className="btn btn--surface btn--sm"
                    onClick={() => {
                      setCategory('all');
                      setActiveFilter({ mode: 'none', badge: '' });
                      jumpToIso(nextUpcomingEvent.iso);
                    }}
                  >
                    <span>Jump to Next Upcoming Event</span>
                    <Icon name="arrow_forward" size={16} />
                  </button>
                )}
              </div>
            )}
          </article>
        </div>
        )}
      </section>

      {/* Section 3: Spotlight Tournament (nearest upcoming featured event only) */}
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
    </div>
  );
}

export default EventsPage;
