import { useMemo, useState } from 'react';
import { formatDisplayDate } from '../../utils/dateUtils.js';
import {
  findLatestPastEvent,
  findNextUpcomingEvent,
  findSpotlightEvent,
  getMonthBoundsIso,
  getTodayLocalIso,
  matchesEventFilter,
  pad2,
} from '../../utils/eventUtils.js';
import EventCalendar from './EventCalendar.jsx';
import EventDetails from './EventDetails.jsx';
import EventFilterControls from './EventFilterControls.jsx';
import EventSpotlight from './EventSpotlight.jsx';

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
      next = {
        mode: 'on',
        onDate: draftOnDate,
        badge: `On: ${formatDisplayDate(draftOnDate)}`,
      };
    } else if (draftMode === 'range') {
      next = {
        mode: 'range',
        fromDate: draftFromDate,
        toDate: draftToDate,
        badge: `${draftFromDate ? formatDisplayDate(draftFromDate) : 'Start'} to ${draftToDate ? formatDisplayDate(draftToDate) : 'End'}`,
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
              Explore upcoming championships, selection trials, and multi-category sub-events
              organized and represented by Wushu Association of Angul.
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
                Days marked in color have scheduled events. Click any highlighted day on the
                calendar to view that day&apos;s event.
              </p>
            </div>

            {allEvents.length > 0 && (
              <EventFilterControls
                activeFilter={activeFilter}
                filterOpen={filterOpen}
                draftMode={draftMode}
                draftOnDate={draftOnDate}
                draftFromDate={draftFromDate}
                draftToDate={draftToDate}
                draftYear={draftYear}
                onToggleFilter={() => setFilterOpen((v) => !v)}
                onCloseFilter={() => setFilterOpen(false)}
                onChangeDraftMode={setDraftMode}
                onChangeDraftOnDate={setDraftOnDate}
                onChangeDraftFromDate={setDraftFromDate}
                onChangeDraftToDate={setDraftToDate}
                onChangeDraftYear={setDraftYear}
                onApplyFilter={applyFilter}
                onResetFilter={resetFilter}
              />
            )}
          </div>

          {allEvents.length === 0 ? (
            <div className="surface-card" style={{ textAlign: 'center', padding: 32 }}>
              <h3 className="t-headline-md" style={{ textTransform: 'uppercase' }}>
                NO EVENTS SCHEDULED YET
              </h3>
              <p className="t-body-md text-muted" style={{ margin: '8px 0 0' }}>
                No tournaments, selection trials, or seminars have been published yet. Check back
                soon for upcoming schedules.
              </p>
            </div>
          ) : (
            <div className="grid-12" style={{ alignItems: 'stretch' }}>
              <EventCalendar
                viewYear={viewYear}
                viewMonth={viewMonth}
                monthEventsMap={monthEventsMap}
                selectedEvent={selectedEvent}
                startOffset={startOffset}
                daysInMonth={daysInMonth}
                monthPrefix={monthPrefix}
                onStepMonth={stepMonth}
                onSelectIso={setSelectedIso}
              />

              <EventDetails
                selectedEvent={selectedEvent}
                todayIso={todayIso}
                showSelectedDetails={showSelectedDetails}
                onToggleSelectedDetails={() => setShowSelectedDetails((v) => !v)}
                activeFilter={activeFilter}
                category={category}
                filteredEventsCount={filteredEvents.length}
                nextUpcomingEvent={nextUpcomingEvent}
                onJumpToUpcoming={() => {
                  setCategory('all');
                  setActiveFilter({ mode: 'none', badge: '' });
                  jumpToIso(nextUpcomingEvent.iso);
                }}
              />
            </div>
          )}
        </section>

        {showSpotlight && spotlightEvent && (
          <EventSpotlight
            spotlightEvent={spotlightEvent}
            showSpotlightDetails={showSpotlightDetails}
            onToggleDetails={() => setShowSpotlightDetails((v) => !v)}
          />
        )}
      </div>
    </div>
  );
}

export default EventsPage;
