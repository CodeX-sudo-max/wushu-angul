import Icon from '../../components/Icon.jsx';
import DojoCard from './DojoCard.jsx';

/**
 * Training centre filter controls and directory grid.
 */
function DojoList({
  dojos,
  localities,
  draftName,
  draftLocality,
  onChangeDraftName,
  onChangeDraftLocality,
  onApplyFilters,
  onClearFilters,
  visibleDojos,
  expandedDojos,
  onToggleDojo,
}) {
  return (
    <>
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
                onChange={(e) => onChangeDraftName(e.target.value)}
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
                onChange={(e) => onChangeDraftLocality(e.target.value)}
                className="field-select"
              >
                <option value="all">
                  {localities.length > 0
                    ? `Any locality • ${localities.join(', ')}`
                    : 'Any locality'}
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
                onClick={onApplyFilters}
              >
                Search Dojos
              </button>
              <button type="button" className="btn btn--surface" onClick={onClearFilters}>
                Clear Filters
              </button>
            </div>
          </div>
        </div>
      </section>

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
              Academy published information is listed separately from formal association approvals.
              No approval status is shown without confirmation.
            </p>
          </div>
        </div>

        {visibleDojos.length === 0 ? (
          <div
            className="surface-card"
            style={{ textAlign: 'center', padding: 32, marginBottom: 28 }}
          >
            <h3 className="t-title-lg" style={{ textTransform: 'uppercase' }}>
              {dojos.length === 0
                ? 'No training centres listed yet'
                : 'No matching training centres found'}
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
                <DojoCard
                  key={dojo.id}
                  dojo={dojo}
                  isOpen={isOpen}
                  onToggle={() => onToggleDojo(dojo.id, isOpen)}
                />
              );
            })}
          </div>
        )}

        <div className="grid-2">
          <div
            className="surface-card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: 14,
            }}
          >
            <div>
              <h3 className="t-title-md" style={{ textTransform: 'uppercase' }}>
                MORE CENTRES TO BE ADDED
              </h3>
              <p className="t-body-md text-muted" style={{ margin: '6px 0 0' }}>
                The association can add new centres as details are confirmed. Contact association
                for details.
              </p>
            </div>
            <a href="#/contact" className="btn btn--surface btn--sm">
              Contact Association for Details
            </a>
          </div>
          <div
            className="surface-card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: 14,
            }}
          >
            <div>
              <h3 className="t-title-md" style={{ textTransform: 'uppercase' }}>
                CHECK BEFORE YOU TRAIN
              </h3>
              <p className="t-body-md text-muted" style={{ margin: '6px 0 0' }}>
                Confirm schedules, eligibility and the academy&apos;s association status before
                making plans.
              </p>
            </div>
            <a href="#/contact" className="btn btn--surface btn--sm">
              Contact Association for Details
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

export default DojoList;
