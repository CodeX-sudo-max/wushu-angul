import PageIntro from '../components/PageIntro.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { achievements } from '../data/siteContent.js'

function AchievementsPage() {
  return (
    <>
      <PageIntro
        eyebrow="Achievements"
        title={<>Hard work.<br /><span>Discipline. Victory.</span></>}
        description="Recognising the athletes, teams and milestones documented in the Angul Wushu Association project."
        image="/images/championship.webp"
        imageAlt="Wushu athletes and officials at a competition"
      />
      <section className="section page-container">
        <SectionHeading
          eyebrow="A record in the making"
          title="Results that tell our story."
          description="Every result reflects hours of practice, the support of a team and the courage to step onto the competition floor."
        />
        <div className="card-grid card-grid--three">
          {achievements.map((achievement) => (
            <article className="achievement-card" key={achievement.title}>
              <img src={achievement.image} alt={achievement.imageAlt} loading="lazy" />
              <div className="achievement-card__body">
                <span className="eyebrow">{achievement.level}</span>
                <h3>{achievement.title}</h3>
                <p>{achievement.detail}</p>
              </div>
            </article>
          ))}
        </div>
        <p className="content-note">
          Names and results shown are transcribed from the supplied project
          materials. Confirm the official result records before public use.
        </p>
      </section>
      <section className="join-banner">
        <div className="page-container join-banner__inner">
          <div><span className="eyebrow eyebrow--light">Every journey begins somewhere</span><h2>Be part of the next story.</h2><p>Find a Wushu centre and ask how to get started.</p></div>
          <a className="button button--light" href="#/dojos">Explore dojos <span aria-hidden="true">→</span></a>
        </div>
      </section>
    </>
  )
}

export default AchievementsPage
