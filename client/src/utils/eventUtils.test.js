import { describe, expect, it } from 'vitest';
import {
  findLatestPastEvent,
  findNextUpcomingEvent,
  findSpotlightEvent,
  getEventStatus,
  getEventType,
  getMonthBoundsIso,
  getTodayLocalIso,
  matchesEventFilter,
} from './eventUtils.js';

describe('eventUtils', () => {
  const sampleEvents = [
    { id: 'past-feat', iso: '2025-02-22', type: 'Tournament', featuredSpotlight: true },
    { id: 'past-sem', iso: '2026-12-14', type: 'Seminars', featuredSpotlight: false },
    { id: 'today-ev', iso: '2026-12-15', type: 'Selection Trials', featuredSpotlight: false },
    { id: 'future-far', iso: '2027-03-20', type: 'Tournament', featuredSpotlight: true },
    { id: 'future-near', iso: '2027-01-10', type: 'Seminars', featuredSpotlight: true },
  ];

  it('formats local date and month bounds accurately', () => {
    const todayIso = getTodayLocalIso(new Date(2026, 11, 15));
    expect(todayIso).toBe('2026-12-15');

    const bounds = getMonthBoundsIso(new Date(2026, 11, 15));
    expect(bounds.year).toBe(2026);
    expect(bounds.monthIndex).toBe(11);
    expect(bounds.firstIso).toBe('2026-12-01');
    expect(bounds.lastIso).toBe('2026-12-31');
  });

  it('computes upcoming vs past status from local date and extracts event type', () => {
    const todayIso = '2026-12-15';
    expect(getEventStatus(sampleEvents[0], todayIso)).toBe('past');
    expect(getEventStatus(sampleEvents[1], todayIso)).toBe('past');
    expect(getEventStatus(sampleEvents[2], todayIso)).toBe('upcoming');
    expect(getEventStatus(sampleEvents[3], todayIso)).toBe('upcoming');

    expect(getEventType(sampleEvents[1])).toBe('Seminars');
    expect(getEventType({ category: 'Upcoming' })).toBe('');
    expect(getEventType({ category: 'Seminars' })).toBe('Seminars');
  });

  it('selects next upcoming, latest past, nearest upcoming spotlight, and filters accurately', () => {
    const todayIso = '2026-12-15';
    expect(findNextUpcomingEvent(sampleEvents, todayIso)?.id).toBe('today-ev');
    expect(findLatestPastEvent(sampleEvents, todayIso)?.id).toBe('past-sem');
    expect(findSpotlightEvent(sampleEvents, todayIso)?.id).toBe('future-near');
    expect(findSpotlightEvent([sampleEvents[0], sampleEvents[2]], todayIso)).toBeNull();

    expect(
      sampleEvents.filter((ev) => matchesEventFilter(ev, { category: 'Upcoming' }, todayIso)),
    ).toHaveLength(3);
    expect(
      sampleEvents.filter((ev) => matchesEventFilter(ev, { category: 'Past Events' }, todayIso)),
    ).toHaveLength(2);
    expect(
      sampleEvents.filter((ev) => matchesEventFilter(ev, { category: 'Seminars' }, todayIso)),
    ).toHaveLength(2);
  });
});
