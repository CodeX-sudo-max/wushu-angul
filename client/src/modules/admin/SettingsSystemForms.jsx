import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api } from '../../services/api.js';

export function SettingsAssetUpload({ label, value, accept, hint, onChange, canUpload }) {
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

export function SystemSettingsForm({ settings, setSettings, onSubmit }) {
  return (
    <form
      onSubmit={onSubmit}
      className="surface-card"
      style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
    >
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
            onChange={(e) => setSettings({ ...settings, faqsPreviewCount: Number(e.target.value) })}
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
  );
}

export function NavbarSettingsForm({ settings, setSettings, onSubmit }) {
  return (
    <form
      onSubmit={onSubmit}
      className="surface-card"
      style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
    >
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
  );
}
