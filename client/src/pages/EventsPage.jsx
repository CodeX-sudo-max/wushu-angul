import { useState } from 'react'
import PageIntro from '../components/PageIntro.jsx'
import { events } from '../data/siteContent.js'

const eventFilters = ['All events', 'Past event', 'Championship']

function EventsPage() {
  const [activeFilter, setActiveFilter] = useState('All events')
  const visibleEvents = activeFilter === 'All events'
    ? events
    : events.filter((event) => event.category === activeFilter)

  return (
    <>
      <PageIntro
        eyebrow="Events & tournaments"
        title={<>Focus. Effort.<br /><span>Competition.</span></>}
        description="Follow championship highlights and look out for official event and selection notices from the association."
        image="/images/event-action.webp"
        imageAlt="Wushu athletes performing at a sporting event"
      />
      <section className="section page-container">
        <div className="section-heading-row events-heading">
          <div>
            <span className="eyebrow">Competition calendar</span>
            <h2>Events & highlights.</h2>
          </div>
          <div className="filter-bar" aria-label="Filter events">
            {eventFilters.map((filter) => (
              <button
                className={`filter-chip${activeFilter === filter ? ' is-selected' : ''}`}
                key={filter}
                type="button"
                aria-pressed={activeFilter === filter}
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>
        <div className="event-list">
          {visibleEvents.map((event) => (
            <article className="event-card" key={event.title}>
              <div className="event-card__image">
                <img src={event.image} alt={event.imageAlt} loading="lazy" />
              </div>
              <div className="event-card__content">
                <div className="event-card__meta">
                  <span className="category-tag">{event.category}</span>
                  <span>{event.date}</span>
                </div>
                <h3>{event.title}</h3>
                <p>{event.description}</p>
                <span className="event-card__location"><span aria-hidden="true">⌖</span> {event.location}</span>
              </div>
              <span className="event-card__arrow" aria-hidden="true">↗</span>
            </article>
          ))}
        </div>
        <p className="content-note">
          Dates and event details shown here come from the supplied project
          materials. Confirm the latest schedule with an official association notice.
        </p>
      </section>
      <section className="join-banner">
        <div className="page-container join-banner__inner">
          <div><span className="eyebrow eyebrow--light">Stay informed</span><h2>Looking for a trial notice?</h2><p>Association notices and schedules are collected on the News page.</p></div>
          <a className="button button--light" href="#/news">View notices <span aria-hidden="true">→</span></a>
        </div>
      </section>
    </>
  )
}

export default EventsPage
