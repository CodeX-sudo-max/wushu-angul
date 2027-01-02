import { useState } from 'react';
import { api } from '../../services/api.js';

function passwordChecks(pw) {
  return {
    length: pw.length >= 8,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    digit: /\d/.test(pw),
    symbol: /[^A-Za-z0-9]/.test(pw),
  };
}

function AdminAccountPanel({ user, onRefreshUser }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwStatus, setPwStatus] = useState('');
  const [pwError, setPwError] = useState('');

  const pwCheck = passwordChecks(newPassword);
  const isNewPwStrong = Object.values(pwCheck).every(Boolean);

  async function handlePasswordChange(e) {
    e.preventDefault();
    setPwStatus('');
    setPwError('');

    if (!isNewPwStrong) {
      setPwError('New password must satisfy all complexity rules listed below.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New password and confirm password do not match.');
      return;
    }

    try {
      await api.changePassword(currentPassword, newPassword, confirmPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwStatus('Password updated cleanly. Earlier sessions were signed out.');
      if (onRefreshUser) await onRefreshUser();
    } catch (err) {
      setPwError(err.message);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="surface-card">
        <h2 className="t-headline-md" style={{ textTransform: 'uppercase', margin: 0 }}>
          My Account Profile
        </h2>
        <p className="t-body-md text-muted" style={{ margin: '6px 0 14px' }}>
          {user.name} • {user.email} • Assigned Roles: <strong>{user.roleName}</strong>
        </p>
        <span className="field-label">Active Permissions ({user.permissions.length})</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {user.permissions.length === 0 ? (
            <span className="t-body-md text-muted">No permissions assigned.</span>
          ) : (
            user.permissions.map((perm) => (
              <span key={perm} className="pill-badge">
                {perm}
              </span>
            ))
          )}
        </div>
      </div>

      <form
        onSubmit={handlePasswordChange}
        className="surface-card"
        style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
      >
        <h3 className="t-title-lg" style={{ textTransform: 'uppercase', margin: 0 }}>
          Change Password
        </h3>
        <div className="grid-3" style={{ gap: 12 }}>
          <div>
            <label htmlFor="pw-current" className="field-label">
              Current Password
            </label>
            <input
              id="pw-current"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="pw-new" className="field-label">
              New Password
            </label>
            <input
              id="pw-new"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="pw-confirm" className="field-label">
              Confirm New Password
            </label>
            <input
              id="pw-confirm"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="field-input"
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: 12 }}>
          <span className={pwCheck.length ? 'text-highlight' : 'text-muted'}>• 8+ chars</span>
          <span className={pwCheck.upper ? 'text-highlight' : 'text-muted'}>• Uppercase</span>
          <span className={pwCheck.lower ? 'text-highlight' : 'text-muted'}>• Lowercase</span>
          <span className={pwCheck.digit ? 'text-highlight' : 'text-muted'}>• Number</span>
          <span className={pwCheck.symbol ? 'text-highlight' : 'text-muted'}>• Symbol</span>
        </div>

        {pwStatus && (
          <div className="admin-banner admin-banner--success" role="status">
            {pwStatus}
          </div>
        )}
        {pwError && (
          <div className="admin-banner admin-banner--error" role="alert">
            {pwError}
          </div>
        )}

        <div>
          <button type="submit" className="btn btn--primary btn--sm">
            Update Password
          </button>
        </div>
      </form>
    </div>
  );
}

export default AdminAccountPanel;
