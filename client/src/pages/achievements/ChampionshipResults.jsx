import Icon from '../../components/Icon.jsx';

const LEVEL_ICONS = {
  International: 'public',
  National: 'flag',
  State: 'emoji_events',
};

const LEVEL_SUBTITLES = {
  International: 'World & Asian Championships',
  National: 'Junior National & Federation Cup',
  State: 'Odisha State Wushu Championships',
};

/**
 * Collapsible championship medal counts grouped by competition level.
 */
function ChampionshipResults({ archive, medalsByLevel, collapsedLevels, onToggleLevel }) {
  return (
    <section className="section-border-top" style={{ background: 'var(--surface-low)' }}>
      <div className="page-container section-py">
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
            03 / CHAMPIONSHIP LEVELS
          </span>
          <h2 className="t-headline-lg" style={{ textTransform: 'uppercase', marginTop: 6 }}>
            MEDALS BY LEVEL
          </h2>
        </div>

        {archive.length === 0 ? (
          <div className="surface-card" style={{ textAlign: 'center', padding: 32 }}>
            <p className="t-body-md text-muted" style={{ margin: 0 }}>
              Championship medal counts by level will appear here once verified competition results
              are added.
            </p>
          </div>
        ) : (
          <div className="grid-3" style={{ alignItems: 'start' }}>
            {medalsByLevel.map((lvl) => {
              const isCollapsed = Boolean(collapsedLevels[lvl.level]);
              return (
                <article
                  key={lvl.level}
                  className="surface-card"
                  style={{ padding: 0, overflow: 'hidden' }}
                >
                  <button
                    type="button"
                    aria-expanded={!isCollapsed}
                    onClick={() => onToggleLevel(lvl.level, isCollapsed)}
                    style={{
                      width: '100%',
                      padding: '16px 20px',
                      background: 'var(--primary-container)',
                      border: 0,
                      borderBottom: isCollapsed ? 0 : '1px solid var(--outline)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                      <Icon
                        name={LEVEL_ICONS[lvl.level] || 'emoji_events'}
                        size={20}
                        className="text-highlight"
                      />
                      <span className="t-title-md" style={{ textTransform: 'uppercase' }}>
                        {lvl.level}
                      </span>
                    </span>
                    <Icon name={isCollapsed ? 'expand_more' : 'expand_less'} size={20} />
                  </button>

                  {!isCollapsed && (
                    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <div className="stats-grid-3" style={{ textAlign: 'center' }}>
                        <div>
                          <span className="t-label-md text-highlight" style={{ display: 'block' }}>
                            Gold
                          </span>
                          <span className="t-headline-md tabular-nums">{lvl.gold}</span>
                        </div>
                        <div>
                          <span className="t-label-md text-muted" style={{ display: 'block' }}>
                            Silver
                          </span>
                          <span className="t-headline-md tabular-nums">{lvl.silver}</span>
                        </div>
                        <div>
                          <span className="t-label-md text-highlight" style={{ display: 'block' }}>
                            Bronze
                          </span>
                          <span className="t-headline-md tabular-nums">{lvl.bronze}</span>
                        </div>
                      </div>

                      <p
                        className="t-label-md text-muted"
                        style={{ margin: 0, textAlign: 'center' }}
                      >
                        {LEVEL_SUBTITLES[lvl.level]}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default ChampionshipResults;
