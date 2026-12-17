import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { api } from '../services/api.js';

function ContactPage({ data }) {
  const details = data?.singletons?.contactDetails || {};
  const enquiryOptions = data?.collections?.enquiryOptions || [];

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [queryType, setQueryType] = useState(enquiryOptions[0]?.value || 'athlete-registration');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setStatusMessage('');
    try {
      const res = await api.submitEnquiry({
        sourceType: 'contact',
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        queryType,
        subject: subject.trim(),
        message: message.trim(),
      });
      setStatusMessage(res.message);
      setFullName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setStatusMessage(err.message || 'Could not submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      className="page-container page-container--narrow-5xl section-py"
      style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 40 }}
    >
      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
        <span className="pill-badge">01 / CONTACT</span>
        <h1 className="t-display" style={{ textTransform: 'uppercase' }}>
          CONTACT US
        </h1>
        <p className="t-body-md text-muted" style={{ margin: 0, maxWidth: 560 }}>
          Get in touch with Wushu Association of Angul for athlete registration, competitions, and training.
        </p>
      </div>

      <div className="grid-2" style={{ gap: 32, alignItems: 'stretch' }}>
        {/* Left Card: Contact Details */}
        <article
          className="surface-card surface-card--accent"
          style={{
            padding: 32,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 20,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 className="t-headline-md" style={{ textTransform: 'uppercase' }}>
              CONTACT DETAILS
            </h2>

            {!details.officeAddress &&
            !details.email &&
            !details.phone &&
            !details.district &&
            !details.officeHours &&
            !details.mapEmbedUrl ? (
              <p className="t-body-md text-muted" style={{ margin: 0 }}>
                Official office address, email, phone number, and directions will appear here once confirmed. You can reach us right now using the enquiry form.
              </p>
            ) : (
              <div>
                {details.officeAddress && (
                  <div style={{ padding: '14px 0', borderBottom: '1px solid var(--outline-variant)', display: 'flex', gap: 14 }}>
                    <span
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        background: 'var(--primary-container)',
                        border: '1px solid rgba(249, 104, 34, 0.45)',
                        color: 'var(--highlight-text)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon name="location_on" size={18} />
                    </span>
                    <div>
                      <span className="t-label-md" style={{ display: 'block' }}>
                        Official Association Address
                      </span>
                      <p className="t-body-md text-muted" style={{ margin: '2px 0 0' }}>
                        {details.officeAddress}
                      </p>
                    </div>
                  </div>
                )}

                {details.email && (
                  <div style={{ padding: '14px 0', borderBottom: '1px solid var(--outline-variant)', display: 'flex', gap: 14 }}>
                    <span
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        background: 'var(--primary-container)',
                        border: '1px solid rgba(249, 104, 34, 0.45)',
                        color: 'var(--highlight-text)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon name="mail" size={18} />
                    </span>
                    <div>
                      <span className="t-label-md" style={{ display: 'block' }}>
                        Email
                      </span>
                      <a href={`mailto:${details.email}`} className="t-body-md text-muted">
                        {details.email}
                      </a>
                    </div>
                  </div>
                )}

                {details.phone && (
                  <div style={{ padding: '14px 0', borderBottom: '1px solid var(--outline-variant)', display: 'flex', gap: 14 }}>
                    <span
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        background: 'var(--primary-container)',
                        border: '1px solid rgba(249, 104, 34, 0.45)',
                        color: 'var(--highlight-text)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon name="call" size={18} />
                    </span>
                    <div>
                      <span className="t-label-md" style={{ display: 'block' }}>
                        Phone
                      </span>
                      <a href={`tel:${details.phone}`} className="t-body-md text-muted tabular-nums">
                        {details.phone}
                      </a>
                    </div>
                  </div>
                )}

                {(details.district || details.officeHours) && (
                  <div style={{ padding: '14px 0', display: 'flex', gap: 14 }}>
                    <span
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        background: 'var(--primary-container)',
                        border: '1px solid rgba(249, 104, 34, 0.45)',
                        color: 'var(--highlight-text)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon name="explore" size={18} />
                    </span>
                    <div>
                      <span className="t-label-md" style={{ display: 'block' }}>
                        District &amp; Office Hours
                      </span>
                      <p className="t-body-md text-muted" style={{ margin: '2px 0 0' }}>
                        {[details.district, details.officeHours].filter(Boolean).join(' • ')}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {details.mapEmbedUrl && (
              <div
                style={{
                  borderRadius: 8,
                  overflow: 'hidden',
                  border: '1px solid var(--outline)',
                  height: 192,
                  background: 'var(--surface-low)',
                }}
              >
                <iframe
                  title="Association office location map"
                  src={details.mapEmbedUrl}
                  style={{ width: '100%', height: '100%', border: 0 }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            )}
          </div>

          {details.mapsLink && (
            <a
              href={details.mapsLink}
              target="_blank"
              rel="noreferrer"
              className="btn btn--primary"
              style={{ width: '100%', textTransform: 'uppercase' }}
            >
              <span>VIEW DIRECTIONS</span>
              <Icon name="arrow_forward" size={18} />
            </a>
          )}
        </article>

        {/* Right Card: Send an Enquiry */}
        <article className="surface-card surface-card--accent" style={{ padding: 32 }}>
          <h2 className="t-headline-md" style={{ textTransform: 'uppercase', marginBottom: 16 }}>
            SEND AN ENQUIRY
          </h2>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label htmlFor="contact-full-name" className="field-label">
                Full Name
              </label>
              <input
                id="contact-full-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="field-input"
              />
            </div>

            <div>
              <label htmlFor="contact-email" className="field-label">
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="field-input"
              />
            </div>

            <div>
              <label htmlFor="contact-phone" className="field-label">
                Phone Number
              </label>
              <input
                id="contact-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter your phone number"
                className="field-input"
              />
            </div>

            <div>
              <label htmlFor="contact-query-type" className="field-label">
                Type of Query
              </label>
              <select
                id="contact-query-type"
                value={queryType}
                onChange={(e) => setQueryType(e.target.value)}
                className="field-select"
              >
                {enquiryOptions.map((opt) => (
                  <option key={opt.id || opt.value} value={opt.value || opt.label}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="contact-subject" className="field-label">
                Subject
              </label>
              <input
                id="contact-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="What is your enquiry about?"
                className="field-input"
              />
            </div>

            <div>
              <label htmlFor="contact-message" className="field-label">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message..."
                className="field-textarea"
              />
            </div>

            {statusMessage && (
              <p className="t-body-md text-orange" role="status" aria-live="polite" style={{ margin: 0 }}>
                {statusMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn btn--primary"
              style={{ width: '100%', textTransform: 'uppercase', marginTop: 4 }}
            >
              <span>{submitting ? 'SENDING...' : 'SEND MESSAGE'}</span>
              <Icon name="arrow_forward" size={18} />
            </button>
          </form>
        </article>
      </div>
    </section>
  );
}

export default ContactPage;
