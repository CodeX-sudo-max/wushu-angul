import { moreNavigation, navigation, officeAddress } from '../data/siteContent.js'
import Brand from './Brand.jsx'

const currentYear = new Date().getFullYear()

function SiteFooter({ apiStatus }) {
  const statusLabel = {
    checking: 'Checking local API…',
    online: 'Local API connected',
    offline: 'Local API offline',
  }[apiStatus]

  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-about">
          <Brand />
          <p>
            Promoting Wushu, developing emerging athletes and encouraging sporting
            excellence across Angul district.
          </p>
          <span className={`api-status api-status--${apiStatus}`}>
            <span className="api-status__dot" />
            {statusLabel}
          </span>
        </div>
        <div className="footer-links">
          <h2>Explore</h2>
          {[...navigation.slice(1), ...moreNavigation].map((item) => (
            <a key={item.route} href={`#/${item.route}`}>{item.label}</a>
          ))}
        </div>
        <div className="footer-contact">
          <h2>Association office</h2>
          <p>{officeAddress}</p>
          <a
            className="text-link"
            href="https://maps.google.com/?q=District+Sports+Complex+Angul"
            target="_blank"
            rel="noreferrer"
          >
            View on map <span aria-hidden="true">↗</span>
          </a>
        </div>
        <div className="footer-newsletter">
          <h2>Stay in the loop</h2>
          <p>Official updates and event notices will appear here.</p>
          <a className="text-link" href="#/news">Explore updates <span aria-hidden="true">→</span></a>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {currentYear} Angul Wushu Association</span>
        <span>District Sports Association · Angul, Odisha</span>
      </div>
    </footer>
  )
}

export default SiteFooter
