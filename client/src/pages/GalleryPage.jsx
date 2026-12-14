import { useState } from 'react'
import PageIntro from '../components/PageIntro.jsx'
import { galleryItems } from '../data/siteContent.js'

const filters = ['All media', 'Training', 'Events', 'Community']

function GalleryPage() {
  const [activeFilter, setActiveFilter] = useState('All media')
  const visibleItems = activeFilter === 'All media'
    ? galleryItems
    : galleryItems.filter((item) => item.category === activeFilter)

  return (
    <>
      <PageIntro
        eyebrow="Gallery"
        title={<>The moments<br /><span>that move us.</span></>}
        description="A visual collection of training, competition and community from the Angul Wushu Association project."
        image="/images/community-training.webp"
        imageAlt="Wushu team gathered after a training session"
      />
      <section className="section page-container">
        <div className="section-heading-row gallery-heading">
          <div><span className="eyebrow">On and off the mat</span><h2>All media.</h2></div>
          <div className="filter-bar" aria-label="Filter gallery">
            {filters.map((filter) => (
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
        <div className="gallery-grid">
          {visibleItems.map((item, index) => (
            <figure className={`gallery-item${index === 0 ? ' gallery-item--wide' : ''}`} key={item.title}>
              <img src={item.image} alt={item.imageAlt} loading="lazy" />
              <figcaption><span>{item.category}</span><strong>{item.title}</strong></figcaption>
            </figure>
          ))}
        </div>
        <p className="content-note">
          Images are reused from the supplied Wushu prototype. Replace them with
          approved association photos before a public launch.
        </p>
      </section>
    </>
  )
}

export default GalleryPage
