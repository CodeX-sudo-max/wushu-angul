import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { api } from '../services/api.js';

function FaqPage({ data }) {
  const faqs = data?.collections?.faqs || [];
  const previewCount = data?.settings?.faqsPreviewCount || 6;

  const [openMap, setOpenMap] = useState({});
  const [showMore, setShowMore] = useState(false);
  const [askOpen, setAskOpen] = useState(false);

  const [fullName, setFullName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [question, setQuestion] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const visibleFaqs = showMore ? faqs : faqs.slice(0, previewCount);

  async function handleAskSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setStatusMessage('');
    try {
      const res = await api.submitEnquiry({
        sourceType: 'faq',
        fullName: fullName.trim(),
        contactInfo: contactInfo.trim(),
        message: question.trim(),
      });
      setStatusMessage(res.message);
      setFullName('');
      setContactInfo('');
      setQuestion('');
    } catch (err) {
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
      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
        <h1 className="t-headline-lg" style={{ textTransform: 'uppercase' }}>
          FREQUENTLY ASKED <span className="text-highlight">QUESTIONS</span>
        </h1>
        <p className="t-body-md text-muted" style={{ margin: 0, maxWidth: 640 }}>
          Everything you need to know about joining a dojo, Wushu disciplines, age categories, and centre affiliation in Angul district.
        </p>
      </div>

      {faqs.length === 0 ? (
        <div className="surface-card" style={{ textAlign: 'center' }}>
          <p className="t-body-md text-muted" style={{ margin: 0 }}>
            No frequently asked questions have been published yet. Use &ldquo;Ask a Question&rdquo; below to send a query to the association.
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
          <button
            type="button"
            className="btn btn--surface"
            onClick={() => setShowMore((v) => !v)}
          >
            <span>{showMore ? 'Show Fewer FAQs' : 'View More FAQs'}</span>
            <Icon name={showMore ? 'expand_less' : 'expand_more'} size={18} />
          </button>
        )}
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => setAskOpen((v) => !v)}
        >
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

          <form onSubmit={handleAskSubmit} className="grid-2" style={{ gap: 16 }}>
            <div>
              <label htmlFor="faq-name" className="field-label">
                Full Name
              </label>
              <input
                id="faq-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your name"
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="faq-contact" className="field-label">
                Email or Phone
              </label>
              <input
                id="faq-contact"
                type="text"
                required
                value={contactInfo}
                onChange={(e) => setContactInfo(e.target.value)}
                placeholder="Enter email or phone number"
                className="field-input"
              />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="faq-question" className="field-label">
                Your Question
              </label>
              <textarea
                id="faq-question"
                rows={3}
                required
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Type your question for the Angul Wushu Association..."
                className="field-textarea"
              />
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
              <span className="t-body-md text-orange" role="status" aria-live="polite">
                {statusMessage}
              </span>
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
