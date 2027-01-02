import { useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import { hasPermission } from './cmsConfig.js';
import {
  NavbarSettingsForm,
  SettingsAssetUpload,
  SystemSettingsForm,
} from './SettingsSystemForms.jsx';

const FONT_OPTIONS = ['Poppins', 'Inter', 'Plus Jakarta Sans', 'Roboto', 'Montserrat'];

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
      <div
        className="surface-card"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h2 className="t-headline-md" style={{ textTransform: 'uppercase', margin: 0 }}>
            Platform Admin Settings
          </h2>
          <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
            Restricted to the Platform Admin account. Controls branding, visual theme, preview
            limits, and menu labels.
          </p>
        </div>
        <span className="pill-badge">
          Media Storage: {storageMode === 'cloudinary' ? 'Cloudinary CDN' : 'Local Disk Fallback'}
        </span>
      </div>

      {status && (
        <div className="admin-banner admin-banner--success" role="status">
          {status}
        </div>
      )}
      {errorMsg && (
        <div className="admin-banner admin-banner--error" role="alert">
          {errorMsg}
        </div>
      )}

      {canLook && (
        <form
          onSubmit={saveLook}
          className="surface-card"
          style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
        >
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
                  <option key={f} value={f}>
                    {f}
                  </option>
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
                <label
                  key={key}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}
                >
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
        <SystemSettingsForm settings={settings} setSettings={setSettings} onSubmit={saveSystem} />
      )}

      {canNavbar && (
        <NavbarSettingsForm settings={settings} setSettings={setSettings} onSubmit={saveNavbar} />
      )}
    </div>
  );
}
