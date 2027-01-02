import Icon from '../../components/Icon.jsx';

/**
 * Date/range/year filter controls and dropdown popover for the event calendar.
 */
function EventFilterControls({
  activeFilter,
  filterOpen,
  draftMode,
  draftOnDate,
  draftFromDate,
  draftToDate,
  draftYear,
  onToggleFilter,
  onCloseFilter,
  onChangeDraftMode,
  onChangeDraftOnDate,
  onChangeDraftFromDate,
  onChangeDraftToDate,
  onChangeDraftYear,
  onApplyFilter,
  onResetFilter,
}) {
  return (
    <div style={{ position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {activeFilter.badge && (
          <span className="pill-badge">
            <span>{activeFilter.badge}</span>
            <button
              type="button"
              aria-label="Clear date filter"
              onClick={onResetFilter}
              style={{
                background: 'transparent',
                border: 0,
                cursor: 'pointer',
                display: 'inline-flex',
                padding: 0,
              }}
            >
              <Icon name="close" size={14} />
            </button>
          </span>
        )}

        <button
          type="button"
          className="btn btn--surface btn--sm"
          aria-expanded={filterOpen}
          onClick={onToggleFilter}
        >
          <Icon name="tune" size={16} className="text-highlight" />
          <span>Filter</span>
          <Icon name="arrow_drop_down" size={18} />
        </button>
      </div>

      {filterOpen && (
        <div className="cal-dropdown">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingBottom: 10,
              borderBottom: '1px solid var(--outline)',
              marginBottom: 14,
            }}
          >
            <span className="t-title-md" style={{ textTransform: 'uppercase' }}>
              Filter Calendar
            </span>
            <button
              type="button"
              aria-label="Close filter dropdown"
              onClick={onCloseFilter}
              style={{ background: 'transparent', border: 0, cursor: 'pointer' }}
            >
              <Icon name="close" size={18} />
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 6,
              marginBottom: 14,
            }}
          >
            {[
              { id: 'on', label: 'On Date' },
              { id: 'range', label: 'From – To' },
              { id: 'year', label: 'Year' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeDraftMode(tab.id)}
                className={`btn btn--xs ${draftMode === tab.id ? 'btn--primary' : 'btn--surface'}`}
                style={{ textTransform: 'uppercase' }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {draftMode === 'on' && (
            <div>
              <label htmlFor="cal-on-date" className="field-label">
                On Date
              </label>
              <input
                id="cal-on-date"
                type="date"
                value={draftOnDate}
                onChange={(e) => onChangeDraftOnDate(e.target.value)}
                className="field-input"
              />
            </div>
          )}

          {draftMode === 'range' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <label htmlFor="cal-from-date" className="field-label">
                  From This Date
                </label>
                <input
                  id="cal-from-date"
                  type="date"
                  value={draftFromDate}
                  onChange={(e) => onChangeDraftFromDate(e.target.value)}
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="cal-to-date" className="field-label">
                  To This Date
                </label>
                <input
                  id="cal-to-date"
                  type="date"
                  value={draftToDate}
                  onChange={(e) => onChangeDraftToDate(e.target.value)}
                  className="field-input"
                />
              </div>
            </div>
          )}

          {draftMode === 'year' && (
            <div>
              <label htmlFor="cal-year-input" className="field-label">
                Year
              </label>
              <input
                id="cal-year-input"
                type="number"
                min="2020"
                max="2035"
                value={draftYear}
                onChange={(e) => onChangeDraftYear(e.target.value)}
                className="field-input"
              />
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 8,
              marginTop: 14,
              paddingTop: 12,
              borderTop: '1px solid var(--outline)',
            }}
          >
            <button type="button" className="btn btn--surface btn--xs" onClick={onResetFilter}>
              Reset
            </button>
            <button type="button" className="btn btn--primary btn--xs" onClick={onApplyFilter}>
              Apply Filter
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default EventFilterControls;
