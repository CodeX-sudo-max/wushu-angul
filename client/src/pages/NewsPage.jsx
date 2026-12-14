import { useState } from 'react'
import PageIntro from '../components/PageIntro.jsx'
import { stories } from '../data/siteContent.js'

const categories = ['All updates', 'Official notice', 'Media coverage', 'Community']

function NewsPage() {
  const [activeCategory, setActiveCategory] = useState('All updates')
  const visibleStories = activeCategory === 'All updates'
    ? stories
    : stories.filter((story) => story.category === activeCategory)

  return (
    <>
      <PageIntro
        eyebrow="News & notices"
        title={<>Stories from<br /><span>our community.</span></>}
        description="Official notices, event updates and the people helping Wushu grow across Angul."
        image="/images/championship.webp"
        imageAlt="Wushu athletes and officials at a championship"
      />
      <section className="section page-container">
        <div className="filter-bar" aria-label="Filter news">
          {categories.map((category) => (
            <button
              className={`filter-chip${activeCategory === category ? ' is-selected' : ''}`}
              key={category}
              type="button"
              aria-pressed={activeCategory === category}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>
        <div className="card-grid card-grid--three">
          {visibleStories.map((story) => (
            <article className="news-card" key={story.title}>
              <div className="news-card__image">
                <img src={story.image} alt={story.imageAlt} loading="lazy" />
                <span className="category-tag">{story.category}</span>
              </div>
              <div className="news-card__body">
                <span className="eyebrow">{story.date}</span>
                <h2>{story.title}</h2>
                <p>{story.description}</p>
                <span className="text-link">Association update <span aria-hidden="true">→</span></span>
              </div>
            </article>
          ))}
        </div>
        <div className="notice-band notice-band--spaced">
          <span className="notice-band__icon" aria-hidden="true">i</span>
          <p>Check the latest official circular before acting on a trial date or registration notice.</p>
        </div>
      </section>
    </>
  )
}

export default NewsPage
