import PageIntro from '../components/PageIntro.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { dojos } from '../data/siteContent.js'

function DojosPage() {
  return (
    <>
      <PageIntro
        eyebrow="Explore dojos"
        title={<>Find your place<br /><span>on the mat.</span></>}
        description="Discover Wushu training locations referenced in the Angul Association project materials."
        image="/images/dojo-training.webp"
        imageAlt="Wushu athlete training at a local centre"
      />
      <section className="section page-container">
        <SectionHeading
          eyebrow="Angul district"
          title="Training centres."
          description="Start with a location near you. Contact the association to confirm current class timings, coach details and affiliation."
        />
        <div className="dojo-grid">
          {dojos.map((dojo, index) => (
            <article className="dojo-card" key={dojo.name}>
              <div className="dojo-card__image">
                <img src={dojo.image} alt={dojo.imageAlt} loading="lazy" />
                <span className="dojo-card__index">0{index + 1}</span>
              </div>
              <div className="dojo-card__body">
                <span className="eyebrow">{dojo.area}</span>
                <h3>{dojo.name}</h3>
                <p><span aria-hidden="true">⌖</span> {dojo.address}</p>
                <a className="text-link" href="#/contact">Ask about this location <span aria-hidden="true">→</span></a>
              </div>
            </article>
          ))}
        </div>
        <div className="notice-band notice-band--spaced">
          <span className="notice-band__icon" aria-hidden="true">!</span>
          <p>
            Training-centre names and locations come from the supplied project
            materials. Please verify centre affiliation, coach credentials and
            schedules directly before visiting.
          </p>
        </div>
      </section>
      <section className="section section--soft">
        <div className="page-container">
          <SectionHeading
            eyebrow="A good place to start"
            title="Before your first session."
            description="Ask the training centre about the details that matter to you and your family."
            align="center"
          />
          <div className="check-grid">
            <div><span>01</span><h3>Confirm the location</h3><p>Check the address and current class schedule before you travel.</p></div>
            <div><span>02</span><h3>Meet the coach</h3><p>Ask about coaching experience, training style and athlete safety.</p></div>
            <div><span>03</span><h3>Ask about eligibility</h3><p>Age requirements and participation rules can vary by programme.</p></div>
          </div>
        </div>
      </section>
    </>
  )
}

export default DojosPage
