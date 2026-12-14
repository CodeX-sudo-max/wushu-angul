import PageIntro from '../components/PageIntro.jsx'
import SectionHeading from '../components/SectionHeading.jsx'

const principles = [
  {
    number: '01',
    title: 'Promote Wushu',
    text: 'Make Wushu more visible and accessible to athletes and families across Angul district.',
  },
  {
    number: '02',
    title: 'Develop athletes',
    text: 'Support emerging talent with opportunities to learn, practise and build confidence.',
  },
  {
    number: '03',
    title: 'Encourage excellence',
    text: 'Celebrate discipline, respect and the commitment it takes to compete.',
  },
]

function AboutPage() {
  return (
    <>
      <PageIntro
        eyebrow="About the association"
        title={<>More than a martial art.<br />A legacy of discipline<br />and <span>excellence.</span></>}
        description="The Wushu Association of Angul is dedicated to promoting, developing and strengthening the sporting culture of Wushu across Angul, Odisha."
      />

      <section className="section page-container about-story">
        <div className="about-story__lead">
          <span className="eyebrow">Our community</span>
          <h2>Building a stronger Wushu community.</h2>
        </div>
        <div className="about-story__body">
          <p>
            We strive to create opportunities for aspiring athletes, encourage
            participation in competitive sports and nurture the next generation
            of Wushu champions.
          </p>
          <p>
            Through grassroots training, competition and community participation,
            the association works to grow the sport across Angul and Talcher.
          </p>
          <a className="text-link" href="#/dojos">Explore training centres <span aria-hidden="true">→</span></a>
        </div>
      </section>

      <section className="section section--soft">
        <div className="page-container">
          <SectionHeading
            eyebrow="Our journey through the years"
            title="A legacy of discipline and excellence."
            description="From grassroots training to competition, Wushu continues to bring athletes and communities together across Angul."
          />
          <div className="principle-grid">
            {principles.map((principle) => (
              <article className="principle-card" key={principle.number}>
                <span>{principle.number}</span>
                <h3>{principle.title}</h3>
                <p>{principle.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section page-container about-disciplines">
        <div className="about-disciplines__image">
          <img src="/images/community-training.webp" alt="Wushu training in an indoor hall" loading="lazy" />
        </div>
        <div className="about-disciplines__copy">
          <span className="eyebrow">The sport</span>
          <h2>One art. Many ways to grow.</h2>
          <p>
            Wushu brings together traditional forms and modern competition.
            Athletes can explore the discipline that suits their interests and
            goals.
          </p>
          <div className="discipline-row">
            <span className="discipline-row__mark">T</span>
            <div><h3>Taolu</h3><p>Precise routines and forms, performed with or without traditional weapons.</p></div>
          </div>
          <div className="discipline-row">
            <span className="discipline-row__mark">S</span>
            <div><h3>Sanda</h3><p>A full-contact combat sport combining striking and takedown techniques.</p></div>
          </div>
        </div>
      </section>

      <section className="notice-band page-container">
        <span className="notice-band__icon" aria-hidden="true">i</span>
        <p>
          Association leadership, coach profiles and official affiliation
          details should be confirmed with the association before publication.
        </p>
      </section>
    </>
  )
}

export default AboutPage
