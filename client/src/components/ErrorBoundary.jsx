import { Component } from 'react';
import Icon from './Icon.jsx';

/**
 * Catches unexpected runtime rendering errors inside page views and offers a retry reset.
 */
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  handleRetry = () => {
    this.setState({ hasError: false });
    if (typeof this.props.onRetry === 'function') {
      this.props.onRetry();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <section
          className="page-container page-container--narrow-4xl section-py"
          style={{ flex: 1 }}
        >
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
            <span className="pill-badge">PAGE ERROR</span>
            <h1 className="t-headline-md" style={{ margin: 0 }}>
              Something went wrong loading this view.
            </h1>
            <p className="t-body-md text-muted" style={{ margin: 0, maxWidth: 480 }}>
              Please try again or choose another section from the menu.
            </p>
            <button type="button" className="btn btn--primary" onClick={this.handleRetry}>
              <span>Retry</span>
              <Icon name="arrow_forward" size={18} />
            </button>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
