import Icon from '../../components/Icon.jsx';

/**
 * Association contact details card with embedded map and directions link.
 */
function ContactDetailsCard({ details }) {
  const hasDetails = Boolean(
    details.officeAddress ||
    details.email ||
    details.phone ||
    details.district ||
    details.officeHours ||
    details.mapEmbedUrl,
  );

  return (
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

        {!hasDetails ? (
          <p className="t-body-md text-muted" style={{ margin: 0 }}>
            Official office address, email, phone number, and directions will appear here once
            confirmed. You can reach us right now using the enquiry form.
          </p>
        ) : (
          <div>
            {details.officeAddress && (
              <div
                style={{
                  padding: '14px 0',
                  borderBottom: '1px solid var(--outline-variant)',
                  display: 'flex',
                  gap: 14,
                }}
              >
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
              <div
                style={{
                  padding: '14px 0',
                  borderBottom: '1px solid var(--outline-variant)',
                  display: 'flex',
                  gap: 14,
                }}
              >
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
              <div
                style={{
                  padding: '14px 0',
                  borderBottom: '1px solid var(--outline-variant)',
                  display: 'flex',
                  gap: 14,
                }}
              >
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
  );
}

export default ContactDetailsCard;
