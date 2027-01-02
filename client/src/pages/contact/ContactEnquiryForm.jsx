import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api } from '../../services/api.js';
import {
  FIELD_MAX_LENGTHS,
  isFeatureDojoSelected,
  validateContactField,
} from './contactValidation.js';
import FeatureDojoFields from './FeatureDojoFields.jsx';

/**
 * Validated Contact enquiry form with conditional "Get My Dojo Featured" fields.
 */
function ContactEnquiryForm({ enquiryOptions }) {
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
    <article className="surface-card surface-card--accent" style={{ padding: 32 }}>
      <h2 className="t-headline-md" style={{ textTransform: 'uppercase', marginBottom: 16 }}>
        SEND AN ENQUIRY
      </h2>

      <form
        noValidate
        onSubmit={handleSubmit}
        style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
      >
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
          <FeatureDojoFields
            values={values}
            fieldErrors={fieldErrors}
            onChangeField={(name, val) => updateField(name, val)}
            onBlurField={handleBlur}
          />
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
  );
}

export default ContactEnquiryForm;
