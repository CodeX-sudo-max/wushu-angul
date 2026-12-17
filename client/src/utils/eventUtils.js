export const EVENT_TYPES = ['Tournament', 'Selection Trials', 'Seminars', 'Workshop', 'Other'];

export function pad2(n) {
  return n < 10 ? `0${n}` : String(n);
}

export function getTodayLocalIso(now = new Date()) {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function getMonthBoundsIso(now = new Date()) {
  const year = now.getFullYear();
  const monthIndex = now.getMonth();
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return {
    year,
    monthIndex,
    firstIso: `${year}-${pad2(monthIndex + 1)}-01`,
    lastIso: `${year}-${pad2(monthIndex + 1)}-${pad2(lastDay)}`,
  };
}

export function getEventStatus(event, todayIso = getTodayLocalIso()) {
  const iso = String(event?.iso || '');
  if (!iso) return 'past';
  return iso >= todayIso ? 'upcoming' : 'past';
}

export function getEventType(event) {
  if (event?.type) return event.type;
  if (event?.category && event.category !== 'Upcoming' && event.category !== 'Past Events') {
    return event.category;
  }
  return '';
}

export function matchesEventFilter(
  event,
  { category = 'all', activeFilter = { mode: 'none' } } = {},
  todayIso = getTodayLocalIso(),
) {
  if (category === 'Upcoming' && getEventStatus(event, todayIso) !== 'upcoming') return false;
  if (category === 'Past Events' && getEventStatus(event, todayIso) !== 'past') return false;
  if (category === 'Seminars' && getEventType(event) !== 'Seminars') return false;

  if (activeFilter.mode === 'on' && activeFilter.onDate) {
    return event.iso === activeFilter.onDate;
  }
  if (activeFilter.mode === 'range') {
    if (activeFilter.fromDate && event.iso < activeFilter.fromDate) return false;
    if (activeFilter.toDate && event.iso > activeFilter.toDate) return false;
  }
  if (activeFilter.mode === 'year' && activeFilter.year) {
    return String(event.iso || '').startsWith(`${activeFilter.year}-`);
  }
  return true;
}

export function findNextUpcomingEvent(events = [], todayIso = getTodayLocalIso()) {
  return (
    [...events]
      .filter((ev) => ev?.iso && ev.iso >= todayIso)
      .sort((a, b) => a.iso.localeCompare(b.iso))[0] || null
  );
}

export function findLatestPastEvent(events = [], todayIso = getTodayLocalIso()) {
  return (
    [...events]
      .filter((ev) => ev?.iso && ev.iso < todayIso)
      .sort((a, b) => b.iso.localeCompare(a.iso))[0] || null
  );
}

export function findSpotlightEvent(events = [], todayIso = getTodayLocalIso()) {
  return (
    [...events]
      .filter((ev) => Boolean(ev?.featuredSpotlight) && ev?.iso && ev.iso >= todayIso)
      .sort((a, b) => a.iso.localeCompare(b.iso))[0] || null
  );
}
