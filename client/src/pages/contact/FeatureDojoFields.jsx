import { FIELD_MAX_LENGTHS } from './contactValidation.js';

/**
 * Conditional dojo fields displayed when "Get My Dojo Featured" is selected.
 */
function FeatureDojoFields({ values, fieldErrors, onChangeField, onBlurField }) {
  return (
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
          required
          maxLength={FIELD_MAX_LENGTHS.dojoName}
          value={values.dojoName}
          onChange={(e) => onChangeField('dojoName', e.target.value)}
          onBlur={() => onBlurField('dojoName')}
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
          required
          maxLength={FIELD_MAX_LENGTHS.dojoLocation}
          value={values.dojoLocation}
          onChange={(e) => onChangeField('dojoLocation', e.target.value)}
          onBlur={() => onBlurField('dojoLocation')}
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
          onChange={(e) => onChangeField('headCoach', e.target.value)}
          onBlur={() => onBlurField('headCoach')}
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
              onChangeField(
                'approxStudents',
                e.target.value.replace(/\D/g, '').slice(0, FIELD_MAX_LENGTHS.approxStudents),
              )
            }
            onBlur={() => onBlurField('approxStudents')}
            aria-invalid={Boolean(fieldErrors.approxStudents)}
            aria-describedby={
              fieldErrors.approxStudents ? 'contact-approx-students-error' : undefined
            }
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
            onChange={(e) => onChangeField('socialLink', e.target.value)}
            onBlur={() => onBlurField('socialLink')}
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
  );
}

export default FeatureDojoFields;
