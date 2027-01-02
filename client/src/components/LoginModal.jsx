import { useState } from 'react';
import { api } from '../services/api.js';
import Icon from './Icon.jsx';

const SHOW_DEMO_EMAILS = import.meta.env.DEV;

const DEMO_ACCOUNTS = SHOW_DEMO_EMAILS
  ? [
      { label: 'Platform Admin', email: 'platform@angulwushu.org' },
      { label: 'Assoc. Admin', email: 'admin@angulwushu.org' },
      { label: 'Coach', email: 'coach@angulwushu.org' },
      { label: 'Media Volunteer', email: 'media@angulwushu.org' },
      { label: 'Office Helper', email: 'office@angulwushu.org' },
    ]
  : [];

function LoginModal({ open, onClose, onSuccess }) {
  const [view, setView] = useState('login'); // 'login' | 'forgot' | 'reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await api.login(email.trim(), password);
      setEmail('');
      setPassword('');
      onSuccess(res.user);
    } catch (err) {
      setError(err.message || 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await api.forgotPassword(email.trim());
      setNotice(res.message);
    } catch (err) {
      setError(err.message || 'Request failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.resetPassword({
        token: resetToken.trim(),
        newPassword,
        confirmPassword,
      });
      setNotice(res.message);
      setResetToken('');
      setNewPassword('');
      setConfirmPassword('');
      setView('login');
    } catch (err) {
      setError(err.message || 'Password reset failed.');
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
            <h2
              id="login-modal-title"
              className="t-headline-md"
              style={{ textTransform: 'uppercase' }}
            >
              {view === 'login'
                ? 'Staff Login'
                : view === 'forgot'
                  ? 'Password Recovery'
                  : 'Reset Password'}
            </h2>
          </div>
          <button
            type="button"
            className="btn btn--icon"
            aria-label="Close login"
            onClick={onClose}
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        {view === 'login' && (
          <form
            onSubmit={handleLogin}
            style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}
          >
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
                placeholder="staff@angulwushu.org"
                className="field-input"
              />
            </div>

            <div>
              <div
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
              >
                <label htmlFor="login-password" className="field-label">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setNotice('');
                    setView('forgot');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    fontSize: 12,
                  }}
                  className="text-highlight"
                >
                  Forgot password?
                </button>
              </div>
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

            {notice && (
              <p className="t-body-md text-muted" role="status" style={{ margin: 0 }}>
                {notice}
              </p>
            )}
            {error && (
              <p className="t-body-md text-orange" role="alert" style={{ margin: 0 }}>
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn btn--primary"
              style={{ width: '100%' }}
            >
              <span>{loading ? 'Signing in...' : 'Sign In'}</span>
              <Icon name="arrow_forward" size={18} />
            </button>

            {SHOW_DEMO_EMAILS && (
              <div style={{ paddingTop: 12, borderTop: '1px solid var(--outline-variant)' }}>
                <p className="t-label-sm text-muted" style={{ margin: '0 0 8px' }}>
                  Local Dev Accounts (fill email; enter your local dev password):
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {DEMO_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      className="btn btn--surface btn--xs"
                      onClick={() => setEmail(acc.email)}
                    >
                      {acc.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </form>
        )}

        {view === 'forgot' && (
          <form
            onSubmit={handleForgot}
            style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            <p className="t-body-md text-muted" style={{ margin: 0 }}>
              Enter your registered staff email to request a one-time reset token, or ask your
              Platform Admin to initiate recovery.
            </p>
            <div>
              <label htmlFor="forgot-email" className="field-label">
                Email Address
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field-input"
              />
            </div>
            {notice && (
              <p className="t-body-md text-muted" role="status" style={{ margin: 0 }}>
                {notice}
              </p>
            )}
            {error && (
              <p className="t-body-md text-orange" role="alert" style={{ margin: 0 }}>
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="btn btn--primary"
              style={{ width: '100%' }}
            >
              {loading ? 'Submitting...' : 'Request Reset Instructions'}
            </button>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <button
                type="button"
                onClick={() => setView('login')}
                style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                className="text-muted"
              >
                Back to Sign In
              </button>
              <button
                type="button"
                onClick={() => setView('reset')}
                style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                className="text-highlight"
              >
                I have a reset token
              </button>
            </div>
          </form>
        )}

        {view === 'reset' && (
          <form
            onSubmit={handleReset}
            style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div>
              <label htmlFor="reset-token" className="field-label">
                Reset Token
              </label>
              <input
                id="reset-token"
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="reset-new-pw" className="field-label">
                New Password
              </label>
              <input
                id="reset-new-pw"
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="8+ chars, upper, lower, number, symbol"
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="reset-confirm-pw" className="field-label">
                Confirm Password
              </label>
              <input
                id="reset-confirm-pw"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="field-input"
              />
            </div>
            {error && (
              <p className="t-body-md text-orange" role="alert" style={{ margin: 0 }}>
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="btn btn--primary"
              style={{ width: '100%' }}
            >
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
            <button
              type="button"
              onClick={() => setView('login')}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                alignSelf: 'flex-start',
                fontSize: 13,
              }}
              className="text-muted"
            >
              Back to Sign In
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default LoginModal;
