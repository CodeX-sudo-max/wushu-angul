import { useState } from 'react'
import PageIntro from '../components/PageIntro.jsx'
import { mapUrl, officeAddress } from '../data/siteContent.js'

const enquiryTypes = [
  'Training and dojo information',
  'Trial or competition',
  'Affiliation',
  'Media or sponsorship',
  'Other',
]

function ContactPage() {
  const [message, setMessage] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    setMessage(
      'This local preview is not connected to an enquiry API yet. Your message has not been sent.',
    )
  }

  return (
    <>
      <PageIntro
        eyebrow="Contact the association"
        title={<>Let’s start<br /><span>a conversation.</span></>}
        description="Questions about training, events or Wushu in Angul? Find the office location or use the enquiry form preview."
        image="/images/community-training.webp"
        imageAlt="Wushu community gathered together"
      />
      <section className="section page-container contact-layout">
        <div className="contact-details">
          <span className="eyebrow">Association office</span>
          <h2>We’re based in Angul.</h2>
          <p>For current contact channels and training information, please confirm details with the association.</p>
          <div className="contact-address">
            <span className="contact-address__icon" aria-hidden="true">⌖</span>
            <div><strong>Office address</strong><p>{officeAddress}</p></div>
          </div>
          <a className="button button--outline" href={mapUrl} target="_blank" rel="noreferrer">
            View on map <span aria-hidden="true">↗</span>
          </a>
          <div className="contact-map">
            <iframe
              title="Map showing the District Sports Complex in Angul"
              src="https://maps.google.com/maps?q=District%20Sports%20Complex%20Angul&t=&z=14&ie=UTF8&iwloc=&output=embed"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
        <div className="contact-form-card">
          <span className="eyebrow">Send an enquiry</span>
          <h2>How can we help?</h2>
          <p className="contact-form-card__intro">
            The form is a frontend preview. The current backend does not yet
            accept or store enquiries.
          </p>
          <form onSubmit={handleSubmit}>
            <label>
              Your name
              <input name="name" autoComplete="name" required placeholder="Enter your name" />
            </label>
            <label>
              Email address
              <input name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
            </label>
            <label>
              What is this about?
              <select name="enquiryType" defaultValue="" required>
                <option value="" disabled>Select an enquiry type</option>
                {enquiryTypes.map((type) => <option key={type}>{type}</option>)}
              </select>
            </label>
            <label>
              Your message
              <textarea name="message" rows="4" required placeholder="Write your message" />
            </label>
            <button className="button" type="submit">Preview enquiry <span aria-hidden="true">→</span></button>
            <p className="form-message" role="status" aria-live="polite">{message}</p>
          </form>
        </div>
      </section>
    </>
  )
}

export default ContactPage
