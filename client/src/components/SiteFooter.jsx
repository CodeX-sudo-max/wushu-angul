import { useState } from 'react'
import Brand from './Brand.jsx'

const currentYear = new Date().getFullYear()

function SiteFooter({ apiStatus }) {
  const [newsletterMessage, setNewsletterMessage] = useState('')
  const statusLabel = {
    checking: 'Checking local API…',
    online: 'Local API connected',
    offline: 'Local API offline',
  }[apiStatus]

  function handleNewsletterSubmit(event) {
    event.preventDefault()
    setNewsletterMessage('Newsletter sign-up is not connected in this preview.')
  }

  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-about">
          <Brand />
          <p>
            Affiliated with Odisha Wushu Association &amp; Wushu Association of India.
          </p>
          <span className={`api-status api-status--${apiStatus}`}>
            <span className="api-status__dot" />
            {statusLabel}
          </span>
        </div>
        <div className="footer-links">
          <h2>Quick Links</h2>
          <a href="#/dojos">Dojo Directory</a>
          <a href="#/achievements">Achievements</a>
          <a href="#/events">Events &amp; News</a>
          <a href="#/faq">Rules &amp; Regulations</a>
        </div>
        <div className="footer-newsletter">
          <h2>Newsletter</h2>
          <form className="newsletter-form" onSubmit={handleNewsletterSubmit}>
            <label className="sr-only" htmlFor="newsletter-email">Your email address</label>
            <input id="newsletter-email" name="email" type="email" placeholder="Your email address" required />
            <button className="button button--small" type="submit">Subscribe</button>
          </form>
          <p className="newsletter-message" role="status" aria-live="polite">{newsletterMessage}</p>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {currentYear} Angul Wushu Association. All rights reserved.</span>
        <span>Affiliated with Odisha Wushu Association &amp; recognized by District Sports Office, Angul, Government of Odisha.</span>
      </div>
    </footer>
  )
}

export default SiteFooter
