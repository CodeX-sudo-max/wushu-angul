import { useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import { hasPermission } from './cmsConfig.js';

export function SettingsPanel({ user, onRefreshPublic }) {
  const [settings, setSettings] = useState(null);
  const [status, setStatus] = useState('');

  const canLook = hasPermission(user, 'look.edit');
  const canSystem = hasPermission(user, 'settings.edit');
  const canNavbar = hasPermission(user, 'navbar.edit');

  useEffect(() => {
    let active = true;
    api
      .getAdminSettings()
      .then((res) => {
        if (active) setSettings(res.settings);
      })
      .catch((err) => {
        if (active) setStatus(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!settings) {
    return <div className="surface-card">{status || 'Loading settings...'}</div>;
  }

  async function saveLook(e) {
    e.preventDefault();
    setStatus('');
    try {
      await api.updateLookSettings({
        siteName: settings.siteName,
        siteLocation: settings.siteLocation,
        crestUrl: settings.crestUrl,
        brandOrange: settings.brandOrange,
        lightPrimary: settings.lightPrimary,
        darkPrimary: settings.darkPrimary,
        defaultTheme: settings.defaultTheme,
        sectionVisibility: settings.sectionVisibility,
      });
      setStatus('Theme, look & section visibility saved.');
      await onRefreshPublic();
    } catch (err) {
      setStatus(err.message);
    }
  }

  async function saveSystem(e) {
    e.preventDefault();
    setStatus('');
    try {
      await api.updateSystemSettings({
        announcementsPreviewCount: settings.announcementsPreviewCount,
        faqsPreviewCount: settings.faqsPreviewCount,
        maxUploadMb: settings.maxUploadMb,
        auditRetentionDays: settings.auditRetentionDays,
      });
      setStatus('System limits & retention settings saved.');
      await onRefreshPublic();
    } catch (err) {
      setStatus(err.message);
    }
  }

  async function saveNavbar(e) {
    e.preventDefault();
    setStatus('');
    try {
      await api.updateNavbarSettings({ navbarItems: settings.navbarItems });
      setStatus('Navbar labels saved.');
      await onRefreshPublic();
    } catch (err) {
      setStatus(err.message);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {status && <p className="t-body-md text-orange" style={{ margin: 0 }}>{status}</p>}

      {canLook && (
        <form onSubmit={saveLook} className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 className="t-headline-md" style={{ textTransform: 'uppercase' }}>
            District Look, Colors &amp; Section Visibility
          </h2>
          <div className="grid-2" style={{ gap: 12 }}>
            <div>
              <label className="field-label">Association Title</label>
              <input
                value={settings.siteName || ''}
                onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Location Subtitle</label>
              <input
                value={settings.siteLocation || ''}
                onChange={(e) => setSettings({ ...settings, siteLocation: e.target.value })}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Association Crest Path / URL</label>
              <input
                value={settings.crestUrl || ''}
                onChange={(e) => setSettings({ ...settings, crestUrl: e.target.value })}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Brand Accent Color (Hex)</label>
              <input
                type="color"
                value={settings.brandOrange || '#F96822'}
                onChange={(e) => setSettings({ ...settings, brandOrange: e.target.value })}
                className="field-input"
                style={{ height: 42, padding: 4 }}
              />
            </div>
            <div>
              <label className="field-label">Light Theme Primary Color (Hex)</label>
              <input
                type="color"
                value={settings.lightPrimary || '#C44400'}
                onChange={(e) => setSettings({ ...settings, lightPrimary: e.target.value })}
                className="field-input"
                style={{ height: 42, padding: 4 }}
              />
            </div>
            <div>
              <label className="field-label">Dark Theme Primary Color (Hex)</label>
              <input
                type="color"
                value={settings.darkPrimary || '#C44400'}
                onChange={(e) => setSettings({ ...settings, darkPrimary: e.target.value })}
                className="field-input"
                style={{ height: 42, padding: 4 }}
              />
            </div>
            <div>
              <label className="field-label">Default Public Theme</label>
              <select
                value={settings.defaultTheme || 'dark'}
                onChange={(e) => setSettings({ ...settings, defaultTheme: e.target.value })}
                className="field-select"
              >
                <option value="dark">Dark Theme</option>
                <option value="light">Light Theme</option>
              </select>
            </div>
          </div>

          <div>
            <h3 className="t-title-md" style={{ marginBottom: 8 }}>
              Section Visibility Toggles
            </h3>
            <div className="grid-3" style={{ gap: 8 }}>
              {Object.entries(settings.sectionVisibility || {}).map(([key, val]) => (
                <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={val !== false}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        sectionVisibility: {
                          ...settings.sectionVisibility,
                          [key]: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>{key}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <button type="submit" className="btn btn--primary btn--sm">
              Save Look &amp; Visibility
            </button>
          </div>
        </form>
      )}

      {canSystem && (
        <form onSubmit={saveSystem} className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3 className="t-title-lg" style={{ textTransform: 'uppercase' }}>
            System Limits &amp; Retention
          </h3>
          <div className="grid-4" style={{ gap: 12 }}>
            <div>
              <label className="field-label">Initial Announcements</label>
              <input
                type="number"
                min={1}
                value={settings.announcementsPreviewCount || 5}
                onChange={(e) =>
                  setSettings({ ...settings, announcementsPreviewCount: Number(e.target.value) })
                }
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Initial FAQs</label>
              <input
                type="number"
                min={1}
                value={settings.faqsPreviewCount || 6}
                onChange={(e) =>
                  setSettings({ ...settings, faqsPreviewCount: Number(e.target.value) })
                }
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Max Upload (MB)</label>
              <input
                type="number"
                min={1}
                value={settings.maxUploadMb || 5}
                onChange={(e) => setSettings({ ...settings, maxUploadMb: Number(e.target.value) })}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Audit Retention (Days)</label>
              <input
                type="number"
                min={30}
                value={settings.auditRetentionDays || 365}
                onChange={(e) =>
                  setSettings({ ...settings, auditRetentionDays: Number(e.target.value) })
                }
                className="field-input"
              />
            </div>
          </div>
          <div>
            <button type="submit" className="btn btn--primary btn--sm">
              Save System Settings
            </button>
          </div>
        </form>
      )}

      {canNavbar && (
        <form onSubmit={saveNavbar} className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 className="t-title-lg" style={{ textTransform: 'uppercase' }}>
            Navbar Menu Labels
          </h3>
          <div className="grid-3" style={{ gap: 10 }}>
            {(settings.navbarItems || []).map((item, idx) => (
              <div key={item.route}>
                <label className="field-label">{item.route}</label>
                <input
                  value={item.label}
                  onChange={(e) => {
                    const copy = [...settings.navbarItems];
                    copy[idx] = { ...copy[idx], label: e.target.value };
                    setSettings({ ...settings, navbarItems: copy });
                  }}
                  className="field-input"
                />
              </div>
            ))}
          </div>
          <div>
            <button type="submit" className="btn btn--primary btn--sm">
              Save Navbar Settings
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export function AuditPanel() {
  const [logs, setLogs] = useState([]);
  const [actor, setActor] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [expandedId, setExpandedId] = useState('');
  const [status, setStatus] = useState('');

  async function load(e) {
    if (e) e.preventDefault();
    try {
      const res = await api.getAuditLogs({ actor, action, from, to, limit: 100 });
      setLogs(res.logs || []);
    } catch (err) {
      setStatus(err.message);
    }
  }

  useEffect(() => {
    let active = true;
    api
      .getAuditLogs({ limit: 100 })
      .then((res) => {
        if (active) setLogs(res.logs || []);
      })
      .catch((err) => {
        if (active) setStatus(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h2 className="t-headline-md" style={{ textTransform: 'uppercase' }}>
          Append-Only Audit Log
        </h2>
        <p className="t-body-md text-muted" style={{ margin: '2px 0 0' }}>
          Permanent immutable record of logins, content updates, permission changes, and visitor submissions.
        </p>
      </div>

      <form onSubmit={load} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <input
          value={actor}
          onChange={(e) => setActor(e.target.value)}
          placeholder="Filter by actor email..."
          className="field-input"
          style={{ width: 200 }}
        />
        <input
          value={action}
          onChange={(e) => setAction(e.target.value)}
          placeholder="Filter by action..."
          className="field-input"
          style={{ width: 180 }}
        />
        <input
          type="date"
          aria-label="From date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="field-input"
          style={{ width: 155 }}
        />
        <input
          type="date"
          aria-label="To date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="field-input"
          style={{ width: 155 }}
        />
        <button type="submit" className="btn btn--primary btn--xs">
          Apply Filter
        </button>
      </form>

      {status && <p className="t-body-md text-orange">{status}</p>}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Summary</th>
              <th>Status</th>
              <th>Diff</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => {
              const hasDiff = log.before !== null || log.after !== null;
              const isOpen = expandedId === log.id;
              return (
                <tr key={log.id}>
                  <td className="tabular-nums">{new Date(log.timestamp).toLocaleString()}</td>
                  <td>
                    <div>{log.actorEmail}</div>
                    <div className="t-label-sm text-muted">{log.actorRole}</div>
                  </td>
                  <td>
                    <code>{log.action}</code>
                  </td>
                  <td>
                    <div>{log.summary}</div>
                    {isOpen && hasDiff && (
                      <pre
                        style={{
                          margin: '8px 0 0',
                          padding: 8,
                          borderRadius: 6,
                          background: 'var(--surface-low)',
                          fontSize: 11,
                          overflowX: 'auto',
                          maxWidth: 420,
                        }}
                      >
                        {JSON.stringify({ before: log.before, after: log.after }, null, 2)}
                      </pre>
                    )}
                  </td>
                  <td>
                    <span className="pill-badge">{log.status}</span>
                  </td>
                  <td>
                    {hasDiff && (
                      <button
                        type="button"
                        className="btn btn--surface btn--xs"
                        onClick={() => setExpandedId(isOpen ? '' : log.id)}
                      >
                        {isOpen ? 'Hide' : 'View'}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
