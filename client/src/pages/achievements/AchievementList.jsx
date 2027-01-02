import Icon from '../../components/Icon.jsx';

const ARCHIVE_FILTERS = [
  { id: 'all', label: 'All Championships' },
  { id: 'International', label: 'International Championships' },
  { id: 'National', label: 'National Championships' },
  { id: 'State', label: 'State Championships' },
  { id: 'School', label: 'School Championships' },
];

/**
 * Filterable championship results archive with expandable detail rows.
 */
function AchievementList({
  archive,
  visibleArchive,
  levelFilter,
  onSelectLevel,
  expandedRows,
  onToggleRow,
}) {
  return (
    <section
      id="archive"
      className="page-container page-container--narrow-5xl section-py section-border-top"
    >
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
          04/ CHAMPIONSHIP ARCHIVE
        </span>
        <h2 className="t-headline-lg" style={{ textTransform: 'uppercase', marginTop: 6 }}>
          RESULTS THAT TELL OUR STORY
        </h2>
      </div>

      {archive.length > 0 && (
        <div
          className="filter-pills"
          style={{ marginBottom: 28 }}
          role="tablist"
          aria-label="Filter championship results"
        >
          {ARCHIVE_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => onSelectLevel(f.id)}
              className={`filter-pill${levelFilter === f.id ? ' is-active' : ''}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {visibleArchive.length === 0 ? (
        <div className="surface-card" style={{ textAlign: 'center', padding: 32 }}>
          <p className="t-body-md text-muted" style={{ margin: 0 }}>
            {archive.length === 0
              ? 'No championship archive entries have been published yet.'
              : 'No championship entries found for the selected category.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {visibleArchive.map((row) => {
            const isOpen = Boolean(expandedRows[row.id]);
            return (
              <article
                key={row.id}
                className="surface-card"
                style={{ padding: 0, overflow: 'hidden' }}
              >
                <div
                  style={{
                    padding: 20,
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 16,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 16,
                      flex: 1,
                      minWidth: 240,
                    }}
                  >
                    <span className="pill-badge tabular-nums">{row.year}</span>
                    <div>
                      <h3 className="t-title-md" style={{ textTransform: 'uppercase' }}>
                        {row.title}
                      </h3>
                      <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
                        {row.summary}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn--surface btn--sm"
                    aria-expanded={isOpen}
                    onClick={() => onToggleRow(row.id, isOpen)}
                  >
                    <span>{isOpen ? 'Hide Details' : 'View Details'}</span>
                    <Icon name={isOpen ? 'expand_less' : 'expand_more'} size={18} />
                  </button>
                </div>

                {isOpen && (
                  <div
                    style={{
                      padding: '16px 20px',
                      borderTop: '1px solid var(--outline-variant)',
                      background: 'var(--surface-low)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 24,
                    }}
                  >
                    {(row.details || []).map((d, idx) => (
                      <div key={`${idx}-${d}`}>
                        <span className="t-body-md">{d}</span>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default AchievementList;
