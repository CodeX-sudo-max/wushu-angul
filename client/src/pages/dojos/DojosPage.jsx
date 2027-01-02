import { useState } from 'react';
import { api } from '../../services/api.js';
import { validateDojoEnquiryField } from '../contact/contactValidation.js';
import DojoDetails from './DojoDetails.jsx';
import DojoList from './DojoList.jsx';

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
  const [ownerValues, setOwnerValues] = useState({ dojoName: '', locality: '', phone: '' });
  const [ownerErrors, setOwnerErrors] = useState({});
  const [ownerTouched, setOwnerTouched] = useState({});
  const [ownerStatus, setOwnerStatus] = useState('');
  const [ownerStatusType, setOwnerStatusType] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const localities = Array.from(new Set(dojos.map((d) => d.locality).filter(Boolean)));

  const visibleDojos = dojos.filter((d) => {
    const matchName = appliedName === 'all' || d.id === appliedName;
    const matchLoc =
      appliedLocality === 'all' ||
      (d.locality || '').toLowerCase() === appliedLocality.toLowerCase();
    return matchName && matchLoc;
  });

  function updateOwnerField(fieldName, rawValue) {
    const nextValues = { ...ownerValues, [fieldName]: rawValue };
    setOwnerValues(nextValues);
    if (ownerStatus) {
      setOwnerStatus('');
      setOwnerStatusType('');
    }
    if (ownerTouched[fieldName] || ownerErrors[fieldName]) {
      const msg = validateDojoEnquiryField(fieldName, nextValues);
      setOwnerErrors((prev) => {
        const next = { ...prev };
        if (msg) next[fieldName] = msg;
        else delete next[fieldName];
        return next;
      });
    }
  }

  function handleOwnerBlur(fieldName) {
    setOwnerTouched((prev) => ({ ...prev, [fieldName]: true }));
    const msg = validateDojoEnquiryField(fieldName, ownerValues);
    setOwnerErrors((prev) => {
      const next = { ...prev };
      if (msg) next[fieldName] = msg;
      else delete next[fieldName];
      return next;
    });
  }

  async function handleOwnerSubmit(e) {
    e.preventDefault();
    const fields = ['dojoName', 'locality', 'phone'];
    const nextTouched = { ...ownerTouched };
    const nextErrors = {};
    for (const fieldName of fields) {
      nextTouched[fieldName] = true;
      const err = validateDojoEnquiryField(fieldName, ownerValues);
      if (err) nextErrors[fieldName] = err;
    }
    setOwnerTouched(nextTouched);
    setOwnerErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setOwnerStatusType('error');
      setOwnerStatus('Please fix the highlighted fields above before sending.');
      return;
    }

    setSubmitting(true);
    setOwnerStatus('');
    setOwnerStatusType('');
    try {
      const res = await api.submitEnquiry({
        sourceType: 'dojo',
        dojoName: ownerValues.dojoName.trim(),
        locality: ownerValues.locality.trim(),
        phone: ownerValues.phone.trim(),
      });
      setOwnerStatusType('success');
      setOwnerStatus(res.message);
      setOwnerValues({ dojoName: '', locality: '', phone: '' });
      setOwnerErrors({});
      setOwnerTouched({});
    } catch (err) {
      if (err.errors && typeof err.errors === 'object') {
        setOwnerErrors((prev) => ({ ...prev, ...err.errors }));
      }
      setOwnerStatusType('error');
      setOwnerStatus(err.message || 'Could not submit dojo enquiry.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="curtain-page">
      {/* Section 1: Hero & Find Your Place on the Mat with Fixed Background Parallax */}
      <div className="parallax-hero section-border-bottom">
        <div className="parallax-hero-bg" aria-hidden="true">
          <img
            src="/images/explore_dojos_bg.webp"
            alt=""
            className="hero-bg-img"
            width={1920}
            height={1080}
          />
          <div className="about-hero-overlay" />
        </div>

        <section className="page-container section-py parallax-hero-content">
          <div className="grid-12" style={{ alignItems: 'center' }}>
            <div
              className="col-span-6 light-frost-card light-frost-card--light-only"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 14,
              }}
            >
              <span className="pill-badge">01 / WUSHU IN ANGUL</span>
              <h1 className="t-headline-lg" style={{ textTransform: 'uppercase' }}>
                DISCOVER WUSHU IN YOUR <span className="text-highlight">NEIGHBOURHOOD.</span>
              </h1>
              <p className="t-body-md" style={{ margin: 0 }}>
                Wushu provides an opportunity to develop physical fitness, discipline, confidence
                and martial arts skills.
              </p>
              <p className="t-body-md text-muted" style={{ margin: 0 }}>
                The Wushu Association of Angul aims to make training opportunities accessible by
                helping individuals discover recognised training centres across the district.
              </p>
              <p className="t-body-md text-muted" style={{ margin: 0 }}>
                Whether you are a beginner or an aspiring competitive athlete, explore the available
                training centres and find the right place to begin your journey.
              </p>
            </div>

            <div
              className="col-span-6"
              style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
            >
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
              <span
                className="t-label-sm text-muted bg-photo-copy"
                style={{ textTransform: 'uppercase' }}
              >
                WUSHU COMMUNITY / ANGUL
              </span>
            </div>
          </div>
        </section>

        <section
          className="page-container"
          style={{ position: 'relative', zIndex: 10, paddingBottom: 64 }}
        >
          <div className="bg-photo-copy" style={{ textAlign: 'center', marginBottom: 32 }}>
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
                padding: 28,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 14,
              }}
            >
              <p className="t-body-md" style={{ margin: 0 }}>
                Discover Wushu training centres across Angul and take the first step towards
                discipline, confidence, strength and sporting excellence.
              </p>
              <p className="t-body-md text-muted" style={{ margin: 0 }}>
                Explore approved training centres, connect with experienced coaches and begin your
                Wushu journey.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 6 }}>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() =>
                    document
                      .getElementById('centre-directory')
                      ?.scrollIntoView({ behavior: 'smooth' })
                  }
                >
                  Explore Training Centres
                </button>
                <button
                  type="button"
                  className="btn btn--surface btn--sm"
                  onClick={() =>
                    document.getElementById('dojo-owners')?.scrollIntoView({ behavior: 'smooth' })
                  }
                >
                  Contact Association
                </button>
              </div>
            </div>

            <div
              className="col-span-6"
              style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
            >
              <div
                style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid var(--outline)' }}
              >
                <img
                  src="/images/home_screen_background_image_light_theme.webp"
                  alt="Wushu athlete performing Taolu sword routine"
                  width={1600}
                  height={900}
                  loading="lazy"
                  style={{ width: '100%', height: 320, objectFit: 'cover' }}
                />
              </div>
              <span
                className="t-label-sm text-muted bg-photo-copy"
                style={{ textTransform: 'uppercase' }}
              >
                WUSHU TAOLU / TRAINING &amp; COMPETITION
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Following Content Sections Slide Up Like a Curtain */}
      <div className="curtain-sections">
        <DojoList
          dojos={dojos}
          localities={localities}
          draftName={draftName}
          draftLocality={draftLocality}
          onChangeDraftName={setDraftName}
          onChangeDraftLocality={setDraftLocality}
          onApplyFilters={() => {
            setAppliedName(draftName);
            setAppliedLocality(draftLocality);
          }}
          onClearFilters={() => {
            setDraftName('all');
            setDraftLocality('all');
            setAppliedName('all');
            setAppliedLocality('all');
          }}
          visibleDojos={visibleDojos}
          expandedDojos={expandedDojos}
          onToggleDojo={(id, isOpen) => setExpandedDojos((prev) => ({ ...prev, [id]: !isOpen }))}
        />

        <DojoDetails
          vis={vis}
          coaches={coaches}
          pillars={pillars}
          ownerFormOpen={ownerFormOpen}
          onToggleOwnerForm={() => setOwnerFormOpen((v) => !v)}
          ownerValues={ownerValues}
          ownerErrors={ownerErrors}
          onChangeOwnerField={updateOwnerField}
          onBlurOwnerField={handleOwnerBlur}
          ownerStatus={ownerStatus}
          ownerStatusType={ownerStatusType}
          submitting={submitting}
          onSubmitOwner={handleOwnerSubmit}
        />
      </div>
    </div>
  );
}

export default DojosPage;
