import Icon from '../../components/Icon.jsx';

/**
 * Coaches directory, why-train pillars, and dojo owner feature enquiry section.
 */
function DojoDetails({
  vis,
  coaches,
  pillars,
  ownerFormOpen,
  onToggleOwnerForm,
  dojoName,
  onChangeDojoName,
  contactInfo,
  onChangeContactInfo,
  ownerStatus,
  submitting,
  onSubmitOwner,
}) {
  return (
    <>
      {vis.dojosCoaches !== false && (
        <section className="page-container section-py section-border-bottom">
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
              04 / COACHES
            </span>
            <h2 className="t-headline-lg" style={{ textTransform: 'uppercase', marginTop: 4 }}>
              LEARN FROM THE PEOPLE WHO GUIDE YOU
            </h2>
            <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
              Behind every athlete&apos;s progress is a coach who inspires, trains and motivates.
            </p>
          </div>

          {coaches.length === 0 ? (
            <div className="surface-card" style={{ textAlign: 'center', padding: 32 }}>
              <p className="t-body-md text-muted" style={{ margin: 0 }}>
                No coach profiles have been published yet. Verified profiles and credentials will appear here once confirmed.
              </p>
            </div>
          ) : (
            <div className="grid-2">
              {coaches.map((coach) => (
                <article
                  key={coach.id}
                  className="surface-card"
                  style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
                    <div className="avatar-circle" style={{ width: 64, height: 64 }}>
                      {coach.photo ? (
                        <img
                          src={coach.photo}
                          alt={coach.name}
                          width={64}
                          height={64}
                          loading="lazy"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <Icon name="person" size={28} />
                      )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
                        {coach.roleBadge}
                      </span>
                      <h3 className="t-title-lg" style={{ textTransform: 'uppercase' }}>
                        {coach.name}
                      </h3>
                      <p className="t-label-md text-muted" style={{ margin: 0 }}>
                        {coach.centreName}
                      </p>
                      <p className="t-body-md" style={{ margin: '4px 0 0' }}>
                        {coach.credentials}
                      </p>
                      <p className="t-body-md text-muted" style={{ margin: 0 }}>
                        <strong>Experience:</strong> {coach.experience}
                      </p>
                      <p className="t-body-md text-muted" style={{ margin: 0 }}>
                        <strong>Specialisation:</strong> {coach.specialisation}
                      </p>
                      <p className="t-body-md text-muted" style={{ margin: 0 }}>
                        <strong>Achievements:</strong> {coach.achievements}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn--surface btn--sm"
                    onClick={() => document.getElementById('centre-directory')?.scrollIntoView({ behavior: 'smooth' })}
                  >
                    View Dojo
                  </button>
                </article>
              ))}

              <article
                className="surface-card"
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8 }}
              >
                <h3 className="t-title-lg" style={{ textTransform: 'uppercase' }}>
                  COACH PROFILES ARE UPDATED AS CONFIRMED
                </h3>
                <p className="t-body-md text-muted" style={{ margin: 0 }}>
                  A professional portrait and credentials will be added after the coach&apos;s identity and permission to use the photograph are confirmed. Verified credentials ensure the highest standard of instruction across Angul.
                </p>
              </article>
            </div>
          )}
        </section>
      )}

      <section className="page-container section-py" style={{ display: 'flex', flexDirection: 'column', gap: 56 }}>
        {vis.dojosWhyTrain !== false && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: 32 }}>
              <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
                05 / WHY TRAIN
              </span>
              <h2 className="t-headline-lg" style={{ textTransform: 'uppercase', marginTop: 4 }}>
                MORE THAN TRAINING. A FOUNDATION FOR EXCELLENCE.
              </h2>
            </div>

            {pillars.length === 0 ? (
              <div className="surface-card" style={{ textAlign: 'center', padding: 32 }}>
                <p className="t-body-md text-muted" style={{ margin: 0 }}>
                  Training programme highlights and pillars will appear here once added.
                </p>
              </div>
            ) : (
              <div className="grid-4">
                {pillars.map((pillar) => (
                  <article
                    key={pillar.id}
                    className="surface-card"
                    style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 10 }}
                  >
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 8,
                        background: 'var(--primary-container)',
                        border: '1px solid rgba(249, 104, 34, 0.5)',
                        color: 'var(--highlight-text)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon name={pillar.icon || 'event_note'} size={20} />
                    </div>
                    <h3 className="t-title-md" style={{ textTransform: 'uppercase' }}>
                      {pillar.title}
                    </h3>
                    <p className="t-body-md text-muted" style={{ margin: 0 }}>
                      {pillar.description}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {vis.dojosOwnerForm !== false && (
          <article
            id="dojo-owners"
            className="surface-card surface-card--accent"
            style={{
              padding: 32,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 16,
            }}
          >
            <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
              06 / FOR DOJO OWNERS
            </span>
            <h2 className="t-headline-lg" style={{ textTransform: 'uppercase' }}>
              WANT YOUR DOJO TO BE FEATURED?
            </h2>
            <p className="t-body-md text-muted" style={{ margin: 0, maxWidth: 640 }}>
              Are you operating a Wushu training centre in Angul? Connect with the Wushu Association of Angul to enquire about affiliation, verification and being listed in the official training-centre directory.
            </p>
            <div className="pill-badge">
              <Icon name="warning" size={16} />
              <span>An enquiry does not grant affiliation or approval.</span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
              <a href="#/contact" className="btn btn--surface">
                Contact the Association
              </a>
              <button
                type="button"
                className="btn btn--primary"
                onClick={onToggleOwnerForm}
              >
                Submit a Dojo Enquiry
              </button>
            </div>

            {ownerFormOpen && (
              <div
                style={{
                  width: '100%',
                  maxWidth: 640,
                  marginTop: 12,
                  paddingTop: 20,
                  borderTop: '1px solid var(--outline)',
                  textAlign: 'left',
                }}
              >
                <form onSubmit={onSubmitOwner} className="grid-2" style={{ gap: 16 }}>
                  <div>
                    <label htmlFor="enq-dojo-name" className="field-label">
                      Dojo / Academy Name
                    </label>
                    <input
                      id="enq-dojo-name"
                      type="text"
                      required
                      value={dojoName}
                      onChange={(e) => onChangeDojoName(e.target.value)}
                      placeholder="Enter dojo or academy name"
                      className="field-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="enq-dojo-locality" className="field-label">
                      Locality &amp; Contact Phone
                    </label>
                    <input
                      id="enq-dojo-locality"
                      type="text"
                      required
                      value={contactInfo}
                      onChange={(e) => onChangeContactInfo(e.target.value)}
                      placeholder="Locality & phone number"
                      className="field-input"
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
                      {ownerStatus}
                    </span>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn btn--primary btn--sm"
                      style={{ marginLeft: 'auto' }}
                    >
                      {submitting ? 'Sending...' : 'Send Enquiry'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </article>
        )}
      </section>
    </>
  );
}

export default DojoDetails;
