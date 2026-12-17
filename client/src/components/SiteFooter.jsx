import { useState } from 'react';
import { api } from '../services/api.js';
import { handleCrestError, resolveCrestUrl } from '../utils/imageUtils.js';

function SiteFooter({ settings, footerData, apiStatus }) {
  const [email, setEmail] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const showNewsletter = settings?.sectionVisibility?.footerNewsletter !== false;

  async function handleSubscribe(e) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setStatusMessage('');
    try {
      const res = await api.subscribeNewsletter(email.trim());
      setStatusMessage(res.message || 'Subscribed!');
      if (!res.alreadySubscribed) setEmail('');
    } catch (err) {
      setStatusMessage(err.message || 'Could not subscribe right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="site-footer">
      <div className="page-container footer-inner">
        <div className="footer-grid">
          <div className="footer-col">
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <img
                src={resolveCrestUrl(settings?.crestUrl)}
                alt="Angul Wushu Association Logo"
                className="brand-crest"
                width={40}
                height={40}
                loading="lazy"
                onError={handleCrestError}
                style={{ width: 40, height: 40 }}
              />
              <span className="t-title-md" style={{ textTransform: 'uppercase' }}>
                {settings?.siteName || 'ANGUL WUSHU ASSOCIATION'}
              </span>
            </div>
            {footerData?.affiliationSubtitle ? (
              <p className="t-body-md text-muted" style={{ maxWidth: 320, margin: 0 }}>
                {footerData.affiliationSubtitle}
              </p>
            ) : (
              <p className="t-body-md text-muted" style={{ maxWidth: 320, margin: 0 }}>
                {settings?.siteLocation || 'Angul, Odisha, India'}
              </p>
            )}
          </div>

          <div className="footer-col">
            <h2 className="t-title-md" style={{ marginBottom: 4 }}>
              Quick Links
            </h2>
            <div className="footer-links">
              <a href="#/dojos" className="footer-link">
                Dojo Directory
              </a>
              <a href="#/achievements" className="footer-link">
                Achievements
              </a>
              <a href="#/events" className="footer-link">
                Events &amp; News
              </a>
              <a href="#/faq" className="footer-link">
                Rules &amp; Regulations
              </a>
            </div>
          </div>

          <div className="footer-col">
            <h2 className="t-title-md">Newsletter</h2>
            {showNewsletter && (
              <form className="footer-newsletter-form" onSubmit={handleSubscribe}>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  aria-label="Your email address"
                  className="field-input"
                  style={{ flex: 1, minWidth: 0, height: 40 }}
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn--primary btn--sm"
                  style={{ flexShrink: 0 }}
                >
                  {submitting ? 'Saving...' : 'Subscribe'}
                </button>
              </form>
            )}
            {statusMessage && (
              <p className="t-label-md text-orange" role="status" aria-live="polite" style={{ margin: 0 }}>
                {statusMessage}
              </p>
            )}
            {(footerData?.facebookUrl ||
              footerData?.xUrl ||
              footerData?.instagramUrl ||
              footerData?.youtubeUrl) ? (
              <div className="footer-socials">
                {footerData.facebookUrl && (
                  <a href={footerData.facebookUrl} target="_blank" rel="noreferrer">
                    Facebook
                  </a>
                )}
                {footerData.xUrl && (
                  <a href={footerData.xUrl} target="_blank" rel="noreferrer">
                    X
                  </a>
                )}
                {footerData.instagramUrl && (
                  <a href={footerData.instagramUrl} target="_blank" rel="noreferrer">
                    Instagram
                  </a>
                )}
                {footerData.youtubeUrl && (
                  <a href={footerData.youtubeUrl} target="_blank" rel="noreferrer">
                    YouTube
                  </a>
                )}
              </div>
            ) : (
              <p className="t-label-sm text-muted" style={{ margin: 0 }}>
                Official social channels will be linked here once verified.
              </p>
            )}
          </div>
        </div>

        <div className="footer-bottom">
          <p style={{ margin: 0 }}>
            {footerData?.copyrightLine || settings?.siteName || 'Angul Wushu Association'}
          </p>
          {footerData?.recognitionLine && (
            <p style={{ margin: 0 }}>{footerData.recognitionLine}</p>
          )}
          <p style={{ margin: '4px 0 0', opacity: 0.75 }}>
            API Status: {apiStatus === 'online' ? 'Connected' : apiStatus === 'checking' ? 'Checking...' : 'Offline'}
          </p>
        </div>
      </div>
    </footer>
  );
}

export default SiteFooter;
