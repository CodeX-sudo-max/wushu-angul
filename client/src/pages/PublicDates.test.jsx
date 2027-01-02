import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import NewsPage from './NewsPage.jsx';
import AchievementHighlights from './achievements/AchievementHighlights.jsx';
import EventDetails from './events/EventDetails.jsx';
import EventSpotlight from './events/EventSpotlight.jsx';

describe('Visitor-facing formatted date display', () => {
  afterEach(() => {
    cleanup();
  });

  it('formats dates as "25 Dec 2026" across News announcements, Media coverage, Events, and Achievements', () => {
    render(
      <NewsPage
        data={{
          settings: {
            announcementsPreviewCount: 5,
            sectionVisibility: { newsMediaCoverage: true },
          },
          collections: {
            announcements: [
              {
                id: 'ann-1',
                title: 'Winter Selection Circular',
                date: '2026-12-25',
                description: 'Official notice',
              },
            ],
            mediaCoverage: [
              {
                id: 'med-1',
                mediaType: 'Newspaper',
                outlet: 'Sample Daily',
                title: 'Angul Wushu Report',
                date: '2026-11-28',
              },
            ],
          },
        }}
      />,
    );

    expect(screen.getByText('25 Dec 2026')).toBeTruthy();
    expect(screen.getByText('28 Nov 2026')).toBeTruthy();
    expect(screen.queryByText('2026-12-25')).toBeNull();
    expect(screen.queryByText('2026-11-28')).toBeNull();

    const sampleEvent = {
      id: 'ev-1',
      title: 'State Open Championship',
      iso: '2026-12-25',
      type: 'Tournament',
      venue: 'Angul Indoor Hall',
      description: 'Annual meet',
      featuredSpotlight: true,
    };

    render(
      <EventDetails
        selectedEvent={sampleEvent}
        todayIso="2026-12-01"
        showSelectedDetails={false}
        onToggleSelectedDetails={() => {}}
        activeFilter={{ mode: 'none' }}
        category="all"
        filteredEventsCount={1}
        nextUpcomingEvent={sampleEvent}
        onJumpToUpcoming={() => {}}
      />,
    );
    expect(screen.getAllByText('25 Dec 2026').length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText('2026-12-25')).toBeNull();

    render(
      <EventSpotlight
        spotlightEvent={sampleEvent}
        showSpotlightDetails={false}
        onToggleDetails={() => {}}
      />,
    );
    expect(screen.getByText('FEATURED EVENT - 25 Dec 2026')).toBeTruthy();

    render(
      <AchievementHighlights
        hasSpotlight
        totalSpotlightMedals={10}
        spotlight={{
          eventTitle: 'National Meet',
          eventDates: '2026-10-05',
          venue: 'Cuttack',
          organisedBy: 'OSWA',
          goldCount: 5,
          silverCount: 3,
          bronzeCount: 2,
          medalists: [],
        }}
      />,
    );
    expect(screen.getByText('5 Oct 2026')).toBeTruthy();
  });
});
