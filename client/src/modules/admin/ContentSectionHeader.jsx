function ContentSectionHeader({
  mode,
  visibleCollections,
  visibleSingletons,
  onSelectMode,
}) {
  return (
    <div
      className="surface-card"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 12,
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <div>
        <h2 className="t-headline-md" style={{ textTransform: 'uppercase' }}>
          CMS Content Manager
        </h2>
        <p className="t-body-md text-muted" style={{ margin: '2px 0 0' }}>
          Only sections permitted by your assigned roles appear here.
        </p>
      </div>

      <select
        aria-label="Select CMS section"
        value={mode}
        onChange={(e) => onSelectMode(e.target.value)}
        className="field-select"
        style={{ width: 320, maxWidth: '100%' }}
      >
        {visibleCollections.length > 0 && (
          <optgroup label="Collections (Multiple Items)">
            {visibleCollections.map((c) => (
              <option key={c.name} value={`col:${c.name}`}>
                {c.label}
              </option>
            ))}
          </optgroup>
        )}
        {visibleSingletons.length > 0 && (
          <optgroup label="Page Sections (Single Item)">
            {visibleSingletons.map((s) => (
              <option key={s.key} value={`sin:${s.key}`}>
                {s.label}
              </option>
            ))}
          </optgroup>
        )}
      </select>
    </div>
  );
}

export default ContentSectionHeader;
