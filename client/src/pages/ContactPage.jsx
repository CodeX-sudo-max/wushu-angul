import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { api } from '../services/api.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_10_REGEX = /^\d{10}$/;
const DIGITS_ONLY_REGEX = /^\d+$/;

const FIELD_MAX_LENGTHS = {
  fullName: 120,
  email: 160,
  phone: 10,
  dojoName: 160,
  dojoLocation: 240,
  headCoach: 120,
  approxStudents: 6,
  socialLink: 300,
  subject: 160,
  message: 2000,
};

function isFeatureDojoSelected(queryType, enquiryOptions) {
  const selectedOption = enquiryOptions.find((opt) => (opt.value || opt.label) === queryType);
  return (
    queryType === 'feature-dojo' ||
    queryType === 'Get My Dojo Featured' ||
    selectedOption?.value === 'feature-dojo' ||
    selectedOption?.label === 'Get My Dojo Featured'
  );
}

function validateContactField(fieldName, values, includeFeatureDojo) {
  const raw = values[fieldName] ?? '';
  const trimmed = String(raw).trim();

  switch (fieldName) {
    case 'fullName':
      if (!trimmed) return 'Please enter your full name.';
      if (trimmed.length > FIELD_MAX_LENGTHS.fullName) {
        return `Full Name must be ${FIELD_MAX_LENGTHS.fullName} characters or fewer.`;
      }
      return '';
    case 'email':
      if (!trimmed) return 'Please enter your email address.';
      if (trimmed.length > FIELD_MAX_LENGTHS.email || !EMAIL_REGEX.test(trimmed)) {
        return 'Please enter a valid email address.';
      }
      return '';
    case 'phone':
      if (!trimmed) return 'Please enter your 10-digit phone number.';
      if (!PHONE_10_REGEX.test(trimmed)) {
        return 'Phone number must be exactly 10 digits.';
      }
      return '';
    case 'queryType':
      return trimmed ? '' : 'Please select a type of query.';
    case 'dojoName':
      if (!includeFeatureDojo) return '';
      if (!trimmed) return 'Please enter your dojo or club name.';
      if (trimmed.length > FIELD_MAX_LENGTHS.dojoName) {
        return `Dojo / Club Name must be ${FIELD_MAX_LENGTHS.dojoName} characters or fewer.`;
      }
      return '';
    case 'dojoLocation':
      if (!includeFeatureDojo) return '';
      if (!trimmed) return 'Please enter your dojo location or address.';
      if (trimmed.length > FIELD_MAX_LENGTHS.dojoLocation) {
        return `Location / Address must be ${FIELD_MAX_LENGTHS.dojoLocation} characters or fewer.`;
      }
      return '';
    case 'headCoach':
      if (!includeFeatureDojo || !trimmed) return '';
      if (trimmed.length > FIELD_MAX_LENGTHS.headCoach) {
        return `Head Coach / Instructor must be ${FIELD_MAX_LENGTHS.headCoach} characters or fewer.`;
      }
      return '';
    case 'approxStudents':
      if (!includeFeatureDojo || !trimmed) return '';
      if (!DIGITS_ONLY_REGEX.test(trimmed) || trimmed.length > FIELD_MAX_LENGTHS.approxStudents) {
        return 'Approx. Students must contain numeric digits only.';
      }
      return '';
    case 'socialLink':
      if (!includeFeatureDojo || !trimmed) return '';
      if (trimmed.length > FIELD_MAX_LENGTHS.socialLink) {
        return `Website / Social Link must be ${FIELD_MAX_LENGTHS.socialLink} characters or fewer.`;
      }
      if (/^(?:javascript|vbscript|data):/i.test(trimmed)) {
        return 'Please enter a valid website or social link.';
      }
      return '';
    case 'subject':
      if (!trimmed) return 'Please enter a subject.';
      if (trimmed.length > FIELD_MAX_LENGTHS.subject) {
        return `Subject must be ${FIELD_MAX_LENGTHS.subject} characters or fewer.`;
      }
      return '';
    case 'message':
      if (!trimmed) return 'Please write your message.';
      if (trimmed.length > FIELD_MAX_LENGTHS.message) {
        return `Message must be ${FIELD_MAX_LENGTHS.message} characters or fewer.`;
      }
      return '';
    default:
      return '';
  }
}

function ContactPage({ data }) {
  const details = data?.singletons?.contactDetails || {};
  const enquiryOptions = data?.collections?.enquiryOptions || [];

  const [values, setValues] = useState({
    fullName: '',
    email: '',
    phone: '',
    queryType: enquiryOptions[0]?.value || 'athlete-registration',
    dojoName: '',
    dojoLocation: '',
    headCoach: '',
    approxStudents: '',
    socialLink: '',
    subject: '',
    message: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [statusMessage, setStatusMessage] = useState('');
  const [statusType, setStatusType] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isFeatureDojo = isFeatureDojoSelected(values.queryType, enquiryOptions);

  function updateField(fieldName, rawValue, nextIncludeFeatureDojo = isFeatureDojo) {
    const nextValues = { ...values, [fieldName]: rawValue };
    setValues(nextValues);
    if (statusMessage) {
      setStatusMessage('');
      setStatusType('');
    }
    if (touched[fieldName] || fieldErrors[fieldName]) {
      const msg = validateContactField(fieldName, nextValues, nextIncludeFeatureDojo);
      setFieldErrors((prev) => {
        const next = { ...prev };
        if (msg) next[fieldName] = msg;
        else delete next[fieldName];
        return next;
      });
    }
  }

  function handleQueryTypeChange(nextQueryType) {
    const nextIsFeatureDojo = isFeatureDojoSelected(nextQueryType, enquiryOptions);
    const nextValues = { ...values, queryType: nextQueryType };
    setValues(nextValues);
    if (statusMessage) {
      setStatusMessage('');
      setStatusType('');
    }
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (!nextIsFeatureDojo) {
        delete next.dojoName;
        delete next.dojoLocation;
        delete next.headCoach;
        delete next.approxStudents;
        delete next.socialLink;
      }
      const queryError = validateContactField('queryType', nextValues, nextIsFeatureDojo);
      if (queryError) next.queryType = queryError;
      else delete next.queryType;
      return next;
    });
  }

  function handleBlur(fieldName) {
    setTouched((prev) => ({ ...prev, [fieldName]: true }));
    const msg = validateContactField(fieldName, values, isFeatureDojo);
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (msg) next[fieldName] = msg;
      else delete next[fieldName];
      return next;
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const activeFields = ['fullName', 'email', 'phone', 'queryType', 'subject', 'message'];
    if (isFeatureDojo) {
      activeFields.push('dojoName', 'dojoLocation', 'headCoach', 'approxStudents', 'socialLink');
    }

    const nextTouched = { ...touched };
    const nextErrors = {};
    for (const fieldName of activeFields) {
      nextTouched[fieldName] = true;
      const err = validateContactField(fieldName, values, isFeatureDojo);
      if (err) nextErrors[fieldName] = err;
    }

    setTouched(nextTouched);
    setFieldErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setStatusType('error');
      setStatusMessage('Please fix the highlighted fields above before sending.');
      return;
    }

    setSubmitting(true);
    setStatusMessage('');
    setStatusType('');
    try {
      const payload = {
        sourceType: 'contact',
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        queryType: values.queryType,
        subject: values.subject.trim(),
        message: values.message.trim(),
      };
      if (isFeatureDojo) {
        payload.dojoName = values.dojoName.trim();
        payload.dojoLocation = values.dojoLocation.trim();
        payload.headCoach = values.headCoach.trim();
        payload.approxStudents = values.approxStudents.trim();
        payload.socialLink = values.socialLink.trim();
      }
      const res = await api.submitEnquiry(payload);
      setStatusType('success');
      setStatusMessage(res.message);
      setValues((prev) => ({
        fullName: '',
        email: '',
        phone: '',
        queryType: prev.queryType,
        dojoName: '',
        dojoLocation: '',
        headCoach: '',
        approxStudents: '',
        socialLink: '',
        subject: '',
        message: '',
      }));
      setFieldErrors({});
      setTouched({});
    } catch (err) {
      if (err.errors && typeof err.errors === 'object') {
        setFieldErrors((prev) => ({ ...prev, ...err.errors }));
      }
      setStatusType('error');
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

          <form noValidate onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label htmlFor="contact-full-name" className="field-label">
                Full Name
              </label>
              <input
                id="contact-full-name"
                type="text"
                required
                maxLength={FIELD_MAX_LENGTHS.fullName}
                value={values.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                onBlur={() => handleBlur('fullName')}
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={fieldErrors.fullName ? 'contact-full-name-error' : undefined}
                placeholder="Enter your full name"
                className={`field-input${fieldErrors.fullName ? ' field-input--invalid' : ''}`}
              />
              {fieldErrors.fullName && (
                <p id="contact-full-name-error" className="field-error" role="alert">
                  {fieldErrors.fullName}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="contact-email" className="field-label">
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                required
                maxLength={FIELD_MAX_LENGTHS.email}
                value={values.email}
                onChange={(e) => updateField('email', e.target.value)}
                onBlur={() => handleBlur('email')}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'contact-email-error' : undefined}
                placeholder="Enter your email address"
                className={`field-input${fieldErrors.email ? ' field-input--invalid' : ''}`}
              />
              {fieldErrors.email && (
                <p id="contact-email-error" className="field-error" role="alert">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="contact-phone" className="field-label">
                Phone Number
              </label>
              <input
                id="contact-phone"
                type="tel"
                inputMode="numeric"
                required
                value={values.phone}
                onChange={(e) => updateField('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                onBlur={() => handleBlur('phone')}
                aria-invalid={Boolean(fieldErrors.phone)}
                aria-describedby={fieldErrors.phone ? 'contact-phone-error' : undefined}
                placeholder="Enter 10-digit mobile number"
                className={`field-input${fieldErrors.phone ? ' field-input--invalid' : ''}`}
              />
              {fieldErrors.phone && (
                <p id="contact-phone-error" className="field-error" role="alert">
                  {fieldErrors.phone}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="contact-query-type" className="field-label">
                Type of Query
              </label>
              <select
                id="contact-query-type"
                value={values.queryType}
                onChange={(e) => handleQueryTypeChange(e.target.value)}
                onBlur={() => handleBlur('queryType')}
                aria-invalid={Boolean(fieldErrors.queryType)}
                aria-describedby={fieldErrors.queryType ? 'contact-query-type-error' : undefined}
                className={`field-select${fieldErrors.queryType ? ' field-input--invalid' : ''}`}
              >
                {enquiryOptions.map((opt) => (
                  <option key={opt.id || opt.value} value={opt.value || opt.label}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {fieldErrors.queryType && (
                <p id="contact-query-type-error" className="field-error" role="alert">
                  {fieldErrors.queryType}
                </p>
              )}
            </div>

            {isFeatureDojo && (
              <div
                style={{
                  borderRadius: 8,
                  background: 'var(--surface-low)',
                  border: '1px solid var(--outline)',
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div>
                  <label htmlFor="contact-dojo-name" className="field-label">
                    Dojo / Club Name
                  </label>
                  <input
                    id="contact-dojo-name"
                    type="text"
                    required={isFeatureDojo}
                    maxLength={FIELD_MAX_LENGTHS.dojoName}
                    value={values.dojoName}
                    onChange={(e) => updateField('dojoName', e.target.value)}
                    onBlur={() => handleBlur('dojoName')}
                    aria-invalid={Boolean(fieldErrors.dojoName)}
                    aria-describedby={fieldErrors.dojoName ? 'contact-dojo-name-error' : undefined}
                    placeholder="Enter your dojo or club name"
                    className={`field-input${fieldErrors.dojoName ? ' field-input--invalid' : ''}`}
                  />
                  {fieldErrors.dojoName && (
                    <p id="contact-dojo-name-error" className="field-error" role="alert">
                      {fieldErrors.dojoName}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="contact-dojo-location" className="field-label">
                    Location / Address
                  </label>
                  <input
                    id="contact-dojo-location"
                    type="text"
                    required={isFeatureDojo}
                    maxLength={FIELD_MAX_LENGTHS.dojoLocation}
                    value={values.dojoLocation}
                    onChange={(e) => updateField('dojoLocation', e.target.value)}
                    onBlur={() => handleBlur('dojoLocation')}
                    aria-invalid={Boolean(fieldErrors.dojoLocation)}
                    aria-describedby={fieldErrors.dojoLocation ? 'contact-dojo-location-error' : undefined}
                    placeholder="Enter street, locality, and area in Angul"
                    className={`field-input${fieldErrors.dojoLocation ? ' field-input--invalid' : ''}`}
                  />
                  {fieldErrors.dojoLocation && (
                    <p id="contact-dojo-location-error" className="field-error" role="alert">
                      {fieldErrors.dojoLocation}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="contact-head-coach" className="field-label">
                    Head Coach / Instructor <span className="text-muted">(Optional)</span>
                  </label>
                  <input
                    id="contact-head-coach"
                    type="text"
                    maxLength={FIELD_MAX_LENGTHS.headCoach}
                    value={values.headCoach}
                    onChange={(e) => updateField('headCoach', e.target.value)}
                    onBlur={() => handleBlur('headCoach')}
                    aria-invalid={Boolean(fieldErrors.headCoach)}
                    aria-describedby={fieldErrors.headCoach ? 'contact-head-coach-error' : undefined}
                    placeholder="Name of the head coach or instructor"
                    className={`field-input${fieldErrors.headCoach ? ' field-input--invalid' : ''}`}
                  />
                  {fieldErrors.headCoach && (
                    <p id="contact-head-coach-error" className="field-error" role="alert">
                      {fieldErrors.headCoach}
                    </p>
                  )}
                </div>

                <div className="grid-2" style={{ gap: 12 }}>
                  <div>
                    <label htmlFor="contact-approx-students" className="field-label">
                      Approx. Students <span className="text-muted">(Optional)</span>
                    </label>
                    <input
                      id="contact-approx-students"
                      type="text"
                      inputMode="numeric"
                      value={values.approxStudents}
                      onChange={(e) =>
                        updateField(
                          'approxStudents',
                          e.target.value.replace(/\D/g, '').slice(0, FIELD_MAX_LENGTHS.approxStudents),
                        )
                      }
                      onBlur={() => handleBlur('approxStudents')}
                      aria-invalid={Boolean(fieldErrors.approxStudents)}
                      aria-describedby={fieldErrors.approxStudents ? 'contact-approx-students-error' : undefined}
                      placeholder="e.g., 40"
                      className={`field-input${fieldErrors.approxStudents ? ' field-input--invalid' : ''}`}
                    />
                    {fieldErrors.approxStudents && (
                      <p id="contact-approx-students-error" className="field-error" role="alert">
                        {fieldErrors.approxStudents}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="contact-social-link" className="field-label">
                      Website / Social Link <span className="text-muted">(Optional)</span>
                    </label>
                    <input
                      id="contact-social-link"
                      type="text"
                      maxLength={FIELD_MAX_LENGTHS.socialLink}
                      value={values.socialLink}
                      onChange={(e) => updateField('socialLink', e.target.value)}
                      onBlur={() => handleBlur('socialLink')}
                      aria-invalid={Boolean(fieldErrors.socialLink)}
                      aria-describedby={fieldErrors.socialLink ? 'contact-social-link-error' : undefined}
                      placeholder="Website or social profile URL"
                      className={`field-input${fieldErrors.socialLink ? ' field-input--invalid' : ''}`}
                    />
                    {fieldErrors.socialLink && (
                      <p id="contact-social-link-error" className="field-error" role="alert">
                        {fieldErrors.socialLink}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="contact-subject" className="field-label">
                Subject
              </label>
              <input
                id="contact-subject"
                type="text"
                required
                maxLength={FIELD_MAX_LENGTHS.subject}
                value={values.subject}
                onChange={(e) => updateField('subject', e.target.value)}
                onBlur={() => handleBlur('subject')}
                aria-invalid={Boolean(fieldErrors.subject)}
                aria-describedby={fieldErrors.subject ? 'contact-subject-error' : undefined}
                placeholder="What is your enquiry about?"
                className={`field-input${fieldErrors.subject ? ' field-input--invalid' : ''}`}
              />
              {fieldErrors.subject && (
                <p id="contact-subject-error" className="field-error" role="alert">
                  {fieldErrors.subject}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="contact-message" className="field-label">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                maxLength={FIELD_MAX_LENGTHS.message}
                value={values.message}
                onChange={(e) => updateField('message', e.target.value)}
                onBlur={() => handleBlur('message')}
                aria-invalid={Boolean(fieldErrors.message)}
                aria-describedby={fieldErrors.message ? 'contact-message-error' : undefined}
                placeholder="Write your message..."
                className={`field-textarea${fieldErrors.message ? ' field-input--invalid' : ''}`}
              />
              {fieldErrors.message && (
                <p id="contact-message-error" className="field-error" role="alert">
                  {fieldErrors.message}
                </p>
              )}
            </div>

            {statusMessage && (
              <p
                className={`form-banner ${statusType === 'error' ? 'form-banner--error' : 'form-banner--success'}`}
                role={statusType === 'error' ? 'alert' : 'status'}
                aria-live="polite"
              >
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
