import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { api } from '../services/api.js';

function DojosPage({ data }) {
  const dojos = data?.collections?.dojos || [];
  const coaches = data?.collections?.coaches || [];
  const pillars = data?.collections?.whyTrainPillars || [];
  const vis = data?.settings?.sectionVisibility || {};

  const [draftName, setDraftName] = useState('all');
  const [draftLocality, setDraftLocality] = useState('all');
  const [appliedName, setAppliedName] = useState('all');
  const [appliedLocality, setAppliedLocality] = useState('all');
  const [expandedDojos, setExpandedDojos] = useState({});

  const [ownerFormOpen, setOwnerFormOpen] = useState(false);
  const [dojoName, setDojoName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [ownerStatus, setOwnerStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const localities = Array.from(new Set(dojos.map((d) => d.locality).filter(Boolean)));

  const visibleDojos = dojos.filter((d) => {
    const matchName = appliedName === 'all' || d.id === appliedName || d.slug === appliedName;
    const matchLoc =
      appliedLocality === 'all' ||
      (d.locality || '').toLowerCase() === appliedLocality.toLowerCase();
    return matchName && matchLoc;
  });

  async function handleOwnerSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setOwnerStatus('');
    try {
      const res = await api.submitEnquiry({
        sourceType: 'dojo',
        dojoName: dojoName.trim(),
        contactInfo: contactInfo.trim(),
      });
      setOwnerStatus(res.message);
      setDojoName('');
      setContactInfo('');
    } catch (err) {
      setOwnerStatus(err.message || 'Could not submit dojo enquiry.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="curtain-page">
      {/* Pinned Hero Background */}
      <div className="curtain-bg-sticky" aria-hidden="true">
        <img
          src="/images/about_us_background_image_first_page.webp"
          alt=""
          className="hero-bg-img"
          width={1500}
          height={844}
        />
        <div className="about-hero-overlay" />
      </div>

      {/* Hero & Find Your Place on the Mat */}
      <div className="section-border-bottom" style={{ position: 'relative', zIndex: 1 }}>
        <section className="page-container section-py" style={{ position: 'relative', zIndex: 10 }}>
          <div className="grid-12" style={{ alignItems: 'center' }}>
            <div
              className="col-span-6 light-frost-card light-frost-card--light-only"
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 14 }}
            >
              <span className="pill-badge">01 / WUSHU IN ANGUL</span>
              <h1 className="t-headline-lg" style={{ textTransform: 'uppercase' }}>
                DISCOVER WUSHU IN YOUR <span className="text-highlight">NEIGHBOURHOOD.</span>
              </h1>
              <p className="t-body-md" style={{ margin: 0 }}>
                Wushu provides an opportunity to develop physical fitness, discipline, confidence and martial arts skills.
              </p>
              <p className="t-body-md text-muted" style={{ margin: 0 }}>
                The Wushu Association of Angul aims to make training opportunities accessible by helping individuals discover recognised training centres across the district.
              </p>
              <p className="t-body-md text-muted" style={{ margin: 0 }}>
                Whether you are a beginner or an aspiring competitive athlete, explore the available training centres and find the right place to begin your journey.
              </p>
            </div>

            <div className="col-span-6" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div
                style={{
                  borderRadius: 12,
                  overflow: 'hidden',
                  border: '1px solid rgba(249, 104, 34, 0.65)',
                }}
              >
                <img
                  src="/images/about_us_light_theme_leadership_section_background_image.webp"
                  alt="Wushu community athletes and coaches gathered in Angul"
                  width={1500}
                  height={844}
                  style={{ width: '100%', height: 320, objectFit: 'cover' }}
                />
              </div>
              <span className="t-label-sm text-muted" style={{ textTransform: 'uppercase' }}>
                WUSHU COMMUNITY / ANGUL
              </span>
            </div>
          </div>
        </section>

        <section
          className="page-container"
          style={{ position: 'relative', zIndex: 10, paddingBottom: 64 }}
        >
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
              TRAINING CENTRES
            </span>
            <h2 className="t-headline-lg" style={{ textTransform: 'uppercase', marginTop: 4 }}>
              FIND YOUR PLACE <span className="text-highlight">ON THE MAT.</span>
            </h2>
          </div>

          <div className="grid-12" style={{ alignItems: 'center' }}>
            <div
              className="col-span-6 surface-card"
              style={{
                background: 'var(--surface-85)',
                backdropFilter: 'blur(8px)',
                padding: 28,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 14,
              }}
            >
              <p className="t-body-md" style={{ margin: 0 }}>
                Discover Wushu training centres across Angul and take the first step towards discipline, confidence, strength and sporting excellence.
              </p>
              <p className="t-body-md text-muted" style={{ margin: 0 }}>
                Explore approved training centres, connect with experienced coaches and begin your Wushu journey.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 6 }}>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => document.getElementById('centre-directory')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  Explore Training Centres
                </button>
                <button
                  type="button"
                  className="btn btn--surface btn--sm"
                  onClick={() => document.getElementById('dojo-owners')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  Contact Association
                </button>
              </div>
            </div>

            <div className="col-span-6" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid var(--outline)' }}>
                <img
                  src="/images/home_screen_background_image_light_theme.webp"
                  alt="Wushu athlete performing Taolu sword routine"
                  width={1600}
                  height={900}
                  loading="lazy"
                  style={{ width: '100%', height: 320, objectFit: 'cover' }}
                />
              </div>
              <span className="t-label-sm text-muted" style={{ textTransform: 'uppercase' }}>
                WUSHU TAOLU / TRAINING &amp; COMPETITION
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Following Content Sections Slide Up Like a Curtain */}
      <div className="curtain-sections">
        {/* Training Centre Finder */}
      <section className="page-container section-py section-border-bottom">
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
            02 / TRAINING CENTRE FINDER
          </span>
          <h2 className="t-headline-lg" style={{ textTransform: 'uppercase', marginTop: 4 }}>
            FIND A WUSHU DOJO NEAR YOU
          </h2>
          <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
            Choose a name or narrow the directory by locality.
          </p>
        </div>

        <div className="page-container--narrow-5xl surface-card" style={{ margin: '0 auto' }}>
          <div className="grid-3" style={{ alignItems: 'end', gap: 16 }}>
            <div>
              <label htmlFor="dojo-name-select" className="field-label">
                Search by Dojo Name
              </label>
              <select
                id="dojo-name-select"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className="field-select"
              >
                <option value="all">Choose a dojo</option>
                {dojos.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dojo-locality-select" className="field-label">
                Location
              </label>
              <select
                id="dojo-locality-select"
                value={draftLocality}
                onChange={(e) => setDraftLocality(e.target.value)}
                className="field-select"
              >
                <option value="all">
                  {localities.length > 0 ? `Any locality • ${localities.join(', ')}` : 'Any locality'}
                </option>
                {localities.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn--primary"
                style={{ flex: 1 }}
                onClick={() => {
                  setAppliedName(draftName);
                  setAppliedLocality(draftLocality);
                }}
              >
                Search Dojos
              </button>
              <button
                type="button"
                className="btn btn--surface"
                onClick={() => {
                  setDraftName('all');
                  setDraftLocality('all');
                  setAppliedName('all');
                  setAppliedLocality('all');
                }}
              >
                Clear Filters
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Centre Directory */}
      <section id="centre-directory" className="page-container section-py section-border-bottom">
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
            03 / CENTRE DIRECTORY
          </span>
          <h2 className="t-headline-lg" style={{ textTransform: 'uppercase', marginTop: 4 }}>
            EXPLORE OUR TRAINING CENTRES
          </h2>
          <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
            Find a suitable training centre and connect with its coaching team.
          </p>
        </div>

        <div
          style={{
            borderRadius: 8,
            background: 'var(--primary-container)',
            border: '1px solid rgba(249, 104, 34, 0.45)',
            padding: '16px 24px',
            marginBottom: 28,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 14,
          }}
        >
          <Icon name="warning" size={20} className="text-highlight" />
          <div>
            <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
              ACADEMY DIRECTORY STATUS
            </span>
            <p className="t-body-md" style={{ margin: '4px 0 0' }}>
              Academy published information is listed separately from formal association approvals. No approval status is shown without confirmation.
            </p>
          </div>
        </div>

        {visibleDojos.length === 0 ? (
          <div className="surface-card" style={{ textAlign: 'center', padding: 32, marginBottom: 28 }}>
            <h3 className="t-title-lg" style={{ textTransform: 'uppercase' }}>
              {dojos.length === 0 ? 'No training centres listed yet' : 'No matching training centres found'}
            </h3>
            <p className="t-body-md text-muted" style={{ margin: '6px 0 0' }}>
              {dojos.length === 0
                ? 'Verified training centres will appear here once added by the association.'
                : 'Try clearing your locality or dojo name filter to view all listed centres.'}
            </p>
          </div>
        ) : (
          <div className="grid-2" style={{ marginBottom: 28 }}>
            {visibleDojos.map((dojo) => {
              const isOpen = Boolean(expandedDojos[dojo.id]);
              return (
                <article
                  key={dojo.id}
                  className="surface-card"
                  style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--outline)' }}>
                      <img
                        src={dojo.image || '/images/about_us_background_image_first_page.webp'}
                        alt={dojo.imageAlt || dojo.name}
                        style={{ width: '100%', height: 224, objectFit: 'cover' }}
                        loading="lazy"
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
                      <h3 className="t-title-lg" style={{ textTransform: 'uppercase' }}>
                        {dojo.name}
                      </h3>
                      <span className="pill-badge">{dojo.statusBadge}</span>
                    </div>

                    {isOpen && (
                      <div
                        style={{
                          borderRadius: 8,
                          background: 'var(--surface-low)',
                          border: '1px solid var(--outline)',
                          padding: 14,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                        }}
                      >
                        <p className="t-body-md" style={{ margin: 0 }}>
                          <strong className="text-highlight">Locality:</strong> {dojo.localityLabel || dojo.locality}
                        </p>
                        <p className="t-body-md text-muted" style={{ margin: 0 }}>
                          <strong>Address:</strong> {dojo.address}
                        </p>
                        <p className="t-body-md text-muted" style={{ margin: 0 }}>
                          <strong>Disciplines:</strong> {dojo.disciplines}
                        </p>
                        <p className="t-body-md text-muted" style={{ margin: 0 }}>
                          <strong>Batches:</strong> {dojo.batches}
                        </p>
                        {dojo.contactNumber && (
                          <p className="t-body-md text-muted" style={{ margin: 0 }}>
                            <strong>Contact:</strong> {dojo.contactNumber}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn--surface"
                    style={{ width: '100%' }}
                    onClick={() =>
                      setExpandedDojos((prev) => ({ ...prev, [dojo.id]: !isOpen }))
                    }
                  >
                    <span>{isOpen ? 'Hide Details' : 'View Details'}</span>
                    <Icon name={isOpen ? 'expand_less' : 'expand_more'} size={18} />
                  </button>
                </article>
              );
            })}
          </div>
        )}

        <div className="grid-2">
          <div
            className="surface-card"
            style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14 }}
          >
            <div>
              <h3 className="t-title-md" style={{ textTransform: 'uppercase' }}>
                MORE CENTRES TO BE ADDED
              </h3>
              <p className="t-body-md text-muted" style={{ margin: '6px 0 0' }}>
                The association can add new centres as details are confirmed. Contact association for details.
              </p>
            </div>
            <a href="#/contact" className="btn btn--surface btn--sm">
              Contact Association for Details
            </a>
          </div>
          <div
            className="surface-card"
            style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14 }}
          >
            <div>
              <h3 className="t-title-md" style={{ textTransform: 'uppercase' }}>
                CHECK BEFORE YOU TRAIN
              </h3>
              <p className="t-body-md text-muted" style={{ margin: '6px 0 0' }}>
                Confirm schedules, eligibility and the academy&apos;s association status before making plans.
              </p>
            </div>
            <a href="#/contact" className="btn btn--surface btn--sm">
              Contact Association for Details
            </a>
          </div>
        </div>
      </section>

      {/* Coaches */}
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
                        <img src={coach.photo} alt={coach.name} width={64} height={64} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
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

      {/* Why Train & For Dojo Owners */}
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
                onClick={() => setOwnerFormOpen((v) => !v)}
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
                <form onSubmit={handleOwnerSubmit} className="grid-2" style={{ gap: 16 }}>
                  <div>
                    <label htmlFor="enq-dojo-name" className="field-label">
                      Dojo / Academy Name
                    </label>
                    <input
                      id="enq-dojo-name"
                      type="text"
                      required
                      value={dojoName}
                      onChange={(e) => setDojoName(e.target.value)}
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
                      onChange={(e) => setContactInfo(e.target.value)}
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
      </div>
    </div>
  );
}

export default DojosPage;
