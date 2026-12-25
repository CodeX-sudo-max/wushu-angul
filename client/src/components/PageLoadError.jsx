import Icon from './Icon.jsx';

/**
 * Friendly fallback displayed when required page data cannot be loaded.
 */
function PageLoadError({ retrying, onRetry }) {
  return (
    <section className="page-container page-container--narrow-4xl section-py" style={{ flex: 1 }}>
      <div
        className="surface-card surface-card--accent"
        role="alert"
        style={{
          textAlign: 'center',
          padding: 40,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <span className="pill-badge">CONNECTION NOTICE</span>
        <h1 className="t-headline-md" style={{ margin: 0 }}>
          We couldn&apos;t load this page.
        </h1>
        <p className="t-body-md text-muted" style={{ margin: 0, maxWidth: 480 }}>
          {retrying
            ? 'Reconnecting and loading page content...'
            : 'Please check your connection and try again.'}
        </p>
        <button
          type="button"
          className="btn btn--primary"
          disabled={retrying}
          onClick={onRetry}
        >
          <span>{retrying ? 'Retrying...' : 'Retry'}</span>
          {!retrying && <Icon name="arrow_forward" size={18} />}
        </button>
      </div>
    </section>
  );
}

export default PageLoadError;
