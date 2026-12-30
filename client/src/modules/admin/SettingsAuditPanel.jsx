import { useEffect, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api } from '../../services/api.js';
import { hasPermission } from './cmsConfig.js';

const FONT_OPTIONS = ['Poppins', 'Inter', 'Plus Jakarta Sans', 'Roboto', 'Montserrat'];

function SettingsAssetUpload({ label, value, accept, hint, onChange, canUpload }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function handleFilePick(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const reader = new FileReader();
      const b64 = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await api.uploadFile({
        fileName: file.name,
        mimeType: file.type,
        dataBase64: b64,
        kind: 'image',
      });
      onChange(res.file.url);
    } catch (err) {
      setError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <label className="field-label">{label}</label>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <input
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className="field-input"
          style={{ flex: 1, minWidth: 180 }}
        />
        {canUpload && (
          <label className="btn btn--surface btn--xs" style={{ cursor: 'pointer' }}>
            <Icon name="upload" size={14} />
            <span>{uploading ? 'Uploading...' : 'Upload'}</span>
            <input
              type="file"
              accept={accept || 'image/png,image/webp,image/jpeg'}
              onChange={handleFilePick}
              style={{ display: 'none' }}
            />
          </label>
        )}
      </div>
      {value && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
          <img
            src={value}
            alt={label}
            style={{
              width: 40,
              height: 40,
              objectFit: 'contain',
              borderRadius: 6,
              border: '1px solid var(--outline)',
              background: 'var(--surface)',
              padding: 3,
            }}
          />
          {hint && <span className="t-label-sm text-muted">{hint}</span>}
        </div>
      )}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

export function SettingsPanel({ user, onRefreshPublic }) {
  const [settings, setSettings] = useState(null);
  const [storageMode, setStorageMode] = useState('local');
  const [status, setStatus] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const canLook = hasPermission(user, 'look.edit');
  const canSystem = hasPermission(user, 'settings.edit');
  const canNavbar = hasPermission(user, 'navbar.edit');

  useEffect(() => {
    let active = true;
    api
      .getAdminSettings()
      .then((res) => {
        if (!active) return;
        setSettings(res.settings);
        setStorageMode(res.storageMode || 'local');
      })
      .catch((err) => {
        if (active) setErrorMsg(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!settings) {
    return <div className="surface-card">{errorMsg || 'Loading platform settings...'}</div>;
  }

  async function saveLook(e) {
    e.preventDefault();
    setStatus('');
    setErrorMsg('');
    try {
      await api.updateLookSettings({
        siteName: settings.siteName,
        siteLocation: settings.siteLocation,
        crestUrl: settings.crestUrl,
        faviconUrl: settings.faviconUrl,
        brandOrange: settings.brandOrange,
        lightPrimary: settings.lightPrimary,
        darkPrimary: settings.darkPrimary,
        fontFamily: settings.fontFamily || 'Poppins',
        defaultTheme: settings.defaultTheme,
        sectionVisibility: settings.sectionVisibility,
      });
      setStatus('Website look, logo, favicon, fonts & section visibility saved.');
      await onRefreshPublic();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function saveSystem(e) {
    e.preventDefault();
    setStatus('');
    setErrorMsg('');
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
      setErrorMsg(err.message);
    }
  }

  async function saveNavbar(e) {
    e.preventDefault();
    setStatus('');
    setErrorMsg('');
    try {
      await api.updateNavbarSettings({ navbarItems: settings.navbarItems });
      setStatus('Navbar menu labels saved.');
      await onRefreshPublic();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="surface-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 className="t-headline-md" style={{ textTransform: 'uppercase', margin: 0 }}>
            Platform Admin Settings
          </h2>
          <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
            Restricted to the Platform Admin account. Controls branding, visual theme, preview limits, and menu labels.
          </p>
        </div>
        <span className="pill-badge">
          Media Storage: {storageMode === 'cloudinary' ? 'Cloudinary CDN' : 'Local Disk Fallback'}
        </span>
      </div>

      {status && <div className="admin-banner admin-banner--success" role="status">{status}</div>}
      {errorMsg && <div className="admin-banner admin-banner--error" role="alert">{errorMsg}</div>}

      {canLook && (
        <form onSubmit={saveLook} className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h3 className="t-title-lg" style={{ textTransform: 'uppercase', margin: 0 }}>
            Branding, Colours, Fonts &amp; Section Visibility
          </h3>
          <div className="grid-2" style={{ gap: 14 }}>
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

            <SettingsAssetUpload
              label="Website Logo / Crest"
              value={settings.crestUrl}
              hint="Displayed in navbar & footer"
              canUpload={canLook}
              onChange={(val) => setSettings({ ...settings, crestUrl: val })}
            />

            <SettingsAssetUpload
              label="Browser Tab Favicon"
              value={settings.faviconUrl || '/images/favicon.png'}
              hint="64x64 PNG or WebP recommended"
              canUpload={canLook}
              onChange={(val) => setSettings({ ...settings, faviconUrl: val })}
            />

            <div>
              <label className="field-label">Typography Font Family</label>
              <select
                value={settings.fontFamily || 'Poppins'}
                onChange={(e) => setSettings({ ...settings, fontFamily: e.target.value })}
                className="field-select"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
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
          </div>

          <div>
            <h4 className="t-title-md" style={{ marginBottom: 8 }}>
              Section Visibility Toggles
            </h4>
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
          <h3 className="t-title-lg" style={{ textTransform: 'uppercase', margin: 0 }}>
            Preview Card Limits &amp; Upload Quota
          </h3>
          <div className="grid-4" style={{ gap: 12 }}>
            <div>
              <label className="field-label">Initial Announcements</label>
              <input
                type="number"
                min={1}
                max={50}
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
                max={50}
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
                max={25}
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
                max={3650}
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
          <div>
            <h3 className="t-title-lg" style={{ textTransform: 'uppercase', margin: 0 }}>
              Navbar Menu Labels
            </h3>
            <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
              Page routes stay fixed in code; only visible menu labels are editable here.
            </p>
          </div>
          <div className="grid-3" style={{ gap: 10 }}>
            {(settings.navbarItems || []).map((item, idx) => (
              <div key={item.route}>
                <label className="field-label">/{item.route}</label>
                <input
                  required
                  maxLength={60}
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
              Save Navbar Labels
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
  const [errorMsg, setErrorMsg] = useState('');

  async function load(e) {
    if (e) e.preventDefault();
    setErrorMsg('');
    try {
      const res = await api.getAuditLogs({ actor, action, from, to, limit: 100 });
      setLogs(res.logs || []);
    } catch (err) {
      setErrorMsg(err.message);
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
        if (active) setErrorMsg(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h2 className="t-headline-md" style={{ textTransform: 'uppercase', margin: 0 }}>
          Append-Only Audit Log
        </h2>
        <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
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

      {errorMsg && <div className="admin-banner admin-banner--error">{errorMsg}</div>}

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
            {logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-muted">No matching audit entries recorded.</td>
              </tr>
            ) : (
              logs.map((log) => {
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
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
