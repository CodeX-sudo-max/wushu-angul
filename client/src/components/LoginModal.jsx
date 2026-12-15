import { useState } from 'react';
import { api } from '../services/api.js';
import Icon from './Icon.jsx';

const SHOW_DEMO_ACCOUNTS = import.meta.env.DEV;

const DEMO_ACCOUNTS = SHOW_DEMO_ACCOUNTS
  ? [
      { label: 'Platform Admin', email: 'platform@angulwushu.org' },
      { label: 'Assoc. Admin', email: 'admin@angulwushu.org' },
      { label: 'Coach', email: 'coach@angulwushu.org' },
      { label: 'Media Volunteer', email: 'media@angulwushu.org' },
      { label: 'Office Helper', email: 'office@angulwushu.org' },
    ]
  : [];

function LoginModal({ open, onClose, onSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.login(email.trim(), password);
      onSuccess(res.user);
      setPassword('');
    } catch (err) {
      setError(err.message || 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel modal-panel--sm">
        <div
          style={{
            padding: '16px 24px',
            borderBottom: '1px solid var(--outline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
              Association Portal
            </span>
            <h2 id="login-modal-title" className="t-headline-md" style={{ textTransform: 'uppercase' }}>
              Staff Login
            </h2>
          </div>
          <button type="button" className="btn btn--icon" aria-label="Close login" onClick={onClose}>
            <Icon name="close" size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label htmlFor="login-email" className="field-label">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@angulwushu.org"
              className="field-input"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="field-label">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="field-input"
            />
          </div>

          {error && (
            <p className="t-body-md text-orange" role="alert" style={{ margin: 0 }}>
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className="btn btn--primary" style={{ width: '100%' }}>
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
            <Icon name="arrow_forward" size={18} />
          </button>

          {SHOW_DEMO_ACCOUNTS && (
            <div style={{ paddingTop: 12, borderTop: '1px solid var(--outline-variant)' }}>
              <p className="t-label-sm text-muted" style={{ margin: '0 0 8px' }}>
                Local Demo Accounts (Password: <code>Wushu@2026</code>)
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    className="btn btn--surface btn--xs"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword('Wushu@2026');
                    }}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

export default LoginModal;
