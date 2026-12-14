import PhotoCard from '../components/PhotoCard.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { events, galleryItems, stories } from '../data/siteContent.js'

function HomePage() {
  const featuredEvent = events[0]

  return (
    <>
      <section className="hero">
        <img
          className="hero__image"
          src="/images/hero-training.webp"
          alt="Wushu athletes training in Angul"
        />
        <div className="hero__shade" />
        <div className="hero__content page-container">
          <span className="hero__kicker"><span /> ANGUL WUSHU ASSOCIATION · ODISHA</span>
          <h1>From Angul<br />to the world,<br /><em>rising through</em><br />Wushu.</h1>
          <p>
            Fostering athletic excellence, martial discipline and cultural
            heritage across Angul district.
          </p>
          <div className="hero__actions">
            <a className="button button--light" href="#/dojos">Find a dojo <span aria-hidden="true">↗</span></a>
            <a className="button button--outline-light" href="#/about">Discover our story</a>
          </div>
          <div className="hero__note">
            <span className="hero__note-mark">武</span>
            <span>Discipline in practice.<br /><strong>Strength in community.</strong></span>
          </div>
        </div>
        <span className="hero__vertical-label">ANGUL · TALCHER · ODISHA</span>
      </section>

      <div className="trust-strip">
        <div className="trust-strip__inner page-container">
          <span className="trust-strip__label">CONNECTED THROUGH WUSHU</span>
          <span>Wushu Association of India</span>
          <span className="trust-strip__divider" />
          <span>Odisha Wushu Association</span>
          <span className="trust-strip__divider" />
          <span>District Sports · Angul</span>
        </div>
      </div>

      <section className="section page-container home-intro">
        <div className="home-intro__copy">
          <span className="eyebrow">A stronger community</span>
          <h2>More than a martial art.<br /><span>A way to grow.</span></h2>
          <p>
            The Wushu Association of Angul works to promote the sport, develop
            emerging athletes and encourage competitive excellence across the
            district.
          </p>
          <a className="text-link" href="#/about">Get to know us <span aria-hidden="true">→</span></a>
        </div>
        <div className="home-intro__image">
          <img src="/images/community-training.webp" alt="Wushu athletes and coaches together" loading="lazy" />
          <div className="image-caption"><span>01</span> ROOTED IN ANGUL, MOVING FORWARD TOGETHER</div>
        </div>
      </section>

      <section className="section section--soft">
        <div className="page-container">
          <SectionHeading
            eyebrow="A path for every athlete"
            title="Find your way into Wushu."
            description="From a first class to the competition floor, discover a community built around focus, respect and steady progress."
          />
          <div className="card-grid card-grid--three">
            <PhotoCard
              image="/images/dojo-training.webp"
              imageAlt="A Wushu athlete practising a form"
              eyebrow="01 / TRAIN"
              title="Find a training centre"
              description="Explore the Angul and Talcher locations listed in the association project."
              href="#/dojos"
            />
            <PhotoCard
              image={featuredEvent.image}
              imageAlt={featuredEvent.imageAlt}
              eyebrow="02 / TAKE PART"
              title="Follow events & trials"
              description="Keep an eye on official notices, event dates and selection information."
              href="#/events"
            />
            <PhotoCard
              image="/images/championship.webp"
              imageAlt="Wushu athletes at a championship"
              eyebrow="03 / CELEBRATE"
              title="See the achievements"
              description="Explore the competition stories and results documented by the association."
              href="#/achievements"
            />
          </div>
        </div>
      </section>

      <section className="section page-container home-feature">
        <div className="home-feature__image">
          <img src={featuredEvent.image} alt={featuredEvent.imageAlt} loading="lazy" />
          <span className="image-stamp">WUSHU<br />IN ODISHA</span>
        </div>
        <div className="home-feature__copy">
          <span className="eyebrow">From the event archive · {featuredEvent.date}</span>
          <h2>{featuredEvent.title}</h2>
          <p>{featuredEvent.description}</p>
          <p className="muted">{featuredEvent.location}</p>
          <a className="button" href="#/events">Explore events <span aria-hidden="true">→</span></a>
        </div>
      </section>

      <section className="section section--soft">
        <div className="page-container">
          <div className="section-heading-row">
            <SectionHeading
              eyebrow="Notes from the association"
              title="Latest updates."
              description="Notices, stories and moments from the Wushu community."
            />
            <a className="text-link section-heading-row__link" href="#/news">All updates <span aria-hidden="true">→</span></a>
          </div>
          <div className="card-grid card-grid--three">
            {stories.map((story) => (
              <PhotoCard
                key={story.title}
                image={story.image}
                imageAlt={story.imageAlt}
                eyebrow={story.category}
                title={story.title}
                description={story.description}
                href="#/news"
              />
            ))}
          </div>
        </div>
      </section>

      <section className="section page-container home-gallery">
        <div className="section-heading-row">
          <SectionHeading
            eyebrow="Life on the mat"
            title="A glimpse of Wushu."
            description="Training, events and community — one frame at a time."
          />
          <a className="text-link section-heading-row__link" href="#/gallery">View gallery <span aria-hidden="true">→</span></a>
        </div>
        <div className="home-gallery__grid">
          {galleryItems.slice(0, 3).map((item) => (
            <a className="gallery-tile" href="#/gallery" key={item.title}>
              <img src={item.image} alt={item.imageAlt} loading="lazy" />
              <span>{item.title}<span aria-hidden="true"> ↗</span></span>
            </a>
          ))}
        </div>
      </section>

      <section className="join-banner">
        <div className="page-container join-banner__inner">
          <div>
            <span className="eyebrow eyebrow--light">Your first step starts here</span>
            <h2>Ready to discover Wushu?</h2>
            <p>Find a training centre or reach out to the association.</p>
          </div>
          <a className="button button--light" href="#/contact">Get in touch <span aria-hidden="true">↗</span></a>
        </div>
      </section>
    </>
  )
}

export default HomePage
