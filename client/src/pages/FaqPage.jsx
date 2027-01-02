import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { api } from '../services/api.js';
import { FIELD_MAX_LENGTHS, validateFaqField } from './contact/contactValidation.js';

function FaqPage({ data }) {
  const faqs = data?.collections?.faqs || [];
  const previewCount = data?.settings?.faqsPreviewCount || 6;

  const [openMap, setOpenMap] = useState({});
  const [showMore, setShowMore] = useState(false);
  const [askOpen, setAskOpen] = useState(false);

  const [values, setValues] = useState({ fullName: '', contactInfo: '', message: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [statusMessage, setStatusMessage] = useState('');
  const [statusType, setStatusType] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const visibleFaqs = showMore ? faqs : faqs.slice(0, previewCount);

  function updateField(fieldName, rawValue) {
    const nextValues = { ...values, [fieldName]: rawValue };
    setValues(nextValues);
    if (statusMessage) {
      setStatusMessage('');
      setStatusType('');
    }
    if (touched[fieldName] || fieldErrors[fieldName]) {
      const msg = validateFaqField(fieldName, nextValues);
      setFieldErrors((prev) => {
        const next = { ...prev };
        if (msg) next[fieldName] = msg;
        else delete next[fieldName];
        return next;
      });
    }
  }

  function handleBlur(fieldName) {
    setTouched((prev) => ({ ...prev, [fieldName]: true }));
    const msg = validateFaqField(fieldName, values);
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (msg) next[fieldName] = msg;
      else delete next[fieldName];
      return next;
    });
  }

  async function handleAskSubmit(e) {
    e.preventDefault();
    const fields = ['fullName', 'contactInfo', 'message'];
    const nextTouched = { ...touched };
    const nextErrors = {};
    for (const fieldName of fields) {
      nextTouched[fieldName] = true;
      const err = validateFaqField(fieldName, values);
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
      const res = await api.submitEnquiry({
        sourceType: 'faq',
        fullName: values.fullName.trim(),
        contactInfo: values.contactInfo.trim(),
        message: values.message.trim(),
      });
      setStatusType('success');
      setStatusMessage(res.message);
      setValues({ fullName: '', contactInfo: '', message: '' });
      setFieldErrors({});
      setTouched({});
    } catch (err) {
      if (err.errors && typeof err.errors === 'object') {
        setFieldErrors((prev) => ({ ...prev, ...err.errors }));
      }
      setStatusType('error');
      setStatusMessage(err.message || 'Could not submit your question.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      className="page-container page-container--narrow-4xl section-py"
      style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 32 }}
    >
      <div
        style={{
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <h1 className="t-headline-lg" style={{ textTransform: 'uppercase' }}>
          FREQUENTLY ASKED <span className="text-highlight">QUESTIONS</span>
        </h1>
        <p className="t-body-md text-muted" style={{ margin: 0, maxWidth: 640 }}>
          Everything you need to know about joining a dojo, Wushu disciplines, age categories, and
          centre affiliation in Angul district.
        </p>
      </div>

      {faqs.length === 0 ? (
        <div className="surface-card" style={{ textAlign: 'center' }}>
          <p className="t-body-md text-muted" style={{ margin: 0 }}>
            No frequently asked questions have been published yet. Use &ldquo;Ask a Question&rdquo;
            below to send a query to the association.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {visibleFaqs.map((faq, idx) => {
            const isOpen = Boolean(openMap[faq.id]);
            const num = faq.number || String(idx + 1).padStart(2, '0');
            return (
              <article key={faq.id} className="faq-card">
                <button
                  type="button"
                  className="faq-trigger"
                  aria-expanded={isOpen}
                  onClick={() => setOpenMap((prev) => ({ ...prev, [faq.id]: !isOpen }))}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 16, minWidth: 0 }}>
                    <span className="t-label-sm text-highlight tabular-nums">{num}</span>
                    <span className="t-title-lg">{faq.question}</span>
                  </span>
                  <Icon name={isOpen ? 'remove' : 'add'} size={20} className="text-highlight" />
                </button>

                {isOpen && (
                  <div
                    style={{
                      padding: '10px 24px 18px 56px',
                      borderTop: '1px solid var(--outline-variant)',
                    }}
                  >
                    <p className="t-body-md text-muted" style={{ margin: 0 }}>
                      {faq.answer}
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14 }}>
        {faqs.length > previewCount && (
          <button type="button" className="btn btn--surface" onClick={() => setShowMore((v) => !v)}>
            <span>{showMore ? 'Show Fewer FAQs' : 'View More FAQs'}</span>
            <Icon name={showMore ? 'expand_less' : 'expand_more'} size={18} />
          </button>
        )}
        <button type="button" className="btn btn--primary" onClick={() => setAskOpen((v) => !v)}>
          <span>Ask a Question</span>
          <Icon name="arrow_forward" size={18} />
        </button>
      </div>

      {askOpen && (
        <div className="surface-card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingBottom: 12,
              borderBottom: '1px solid var(--outline)',
              marginBottom: 16,
            }}
          >
            <h2 className="t-title-lg" style={{ textTransform: 'uppercase' }}>
              Submit Your Question
            </h2>
            <button
              type="button"
              className="btn btn--icon"
              aria-label="Close question form"
              onClick={() => setAskOpen(false)}
            >
              <Icon name="close" size={18} />
            </button>
          </div>

          <form noValidate onSubmit={handleAskSubmit} className="grid-2" style={{ gap: 16 }}>
            <div>
              <label htmlFor="faq-name" className="field-label">
                Full Name
              </label>
              <input
                id="faq-name"
                type="text"
                required
                maxLength={FIELD_MAX_LENGTHS.fullName}
                value={values.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                onBlur={() => handleBlur('fullName')}
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={fieldErrors.fullName ? 'faq-name-error' : undefined}
                placeholder="Enter your name"
                className={`field-input${fieldErrors.fullName ? ' field-input--invalid' : ''}`}
              />
              {fieldErrors.fullName && (
                <p id="faq-name-error" className="field-error" role="alert">
                  {fieldErrors.fullName}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="faq-contact" className="field-label">
                Email or Phone
              </label>
              <input
                id="faq-contact"
                type="text"
                required
                maxLength={FIELD_MAX_LENGTHS.contactInfo}
                value={values.contactInfo}
                onChange={(e) => updateField('contactInfo', e.target.value)}
                onBlur={() => handleBlur('contactInfo')}
                aria-invalid={Boolean(fieldErrors.contactInfo)}
                aria-describedby={
                  fieldErrors.contactInfo
                    ? 'faq-contact-error faq-contact-hint'
                    : 'faq-contact-hint'
                }
                placeholder="Enter email or 10-digit phone number"
                className={`field-input${fieldErrors.contactInfo ? ' field-input--invalid' : ''}`}
              />
              <p
                id="faq-contact-hint"
                className="t-label-sm text-muted"
                style={{ margin: '4px 0 0' }}
              >
                Enter a valid email address or a 10-digit phone number.
              </p>
              {fieldErrors.contactInfo && (
                <p id="faq-contact-error" className="field-error" role="alert">
                  {fieldErrors.contactInfo}
                </p>
              )}
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="faq-question" className="field-label">
                Your Question
              </label>
              <textarea
                id="faq-question"
                rows={3}
                required
                maxLength={FIELD_MAX_LENGTHS.message}
                value={values.message}
                onChange={(e) => updateField('message', e.target.value)}
                onBlur={() => handleBlur('message')}
                aria-invalid={Boolean(fieldErrors.message)}
                aria-describedby={fieldErrors.message ? 'faq-question-error' : undefined}
                placeholder="Type your question for the Angul Wushu Association..."
                className={`field-textarea${fieldErrors.message ? ' field-input--invalid' : ''}`}
              />
              {fieldErrors.message && (
                <p id="faq-question-error" className="field-error" role="alert">
                  {fieldErrors.message}
                </p>
              )}
            </div>
            <div
              style={{
                gridColumn: '1 / -1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              {statusMessage && (
                <div
                  role={statusType === 'error' ? 'alert' : 'status'}
                  aria-live="polite"
                  className={`t-body-md ${statusType === 'error' ? 'field-error' : 'text-orange'}`}
                  style={{ margin: 0 }}
                >
                  {statusMessage}
                </div>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="btn btn--primary btn--sm"
                style={{ marginLeft: 'auto' }}
              >
                {submitting ? 'Sending...' : 'Send Question'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

export default FaqPage;
