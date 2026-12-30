import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api } from '../../services/api.js';

function FieldControl({ field, value, onChange, canUpload, maxUploadMb = 5 }) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  async function handleFilePick(e, kind) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError('');
    const isImageUpload = field.type === 'upload' && field.uploadKind !== 'document';
    const isDocUpload = field.type === 'upload' && field.uploadKind === 'document';
    const allowedImages = ['image/jpeg', 'image/png', 'image/webp'];
    const allowedDocs = ['application/pdf'];
    const allowed = isImageUpload ? allowedImages : isDocUpload ? allowedDocs : [...allowedImages, ...allowedDocs];

    if (!allowed.includes(file.type)) {
      setUploadError(
        isImageUpload
          ? 'Please select a valid JPG, PNG, or WebP image.'
          : 'Please select a valid PDF document.',
      );
      return;
    }

    const maxBytes = Math.max(1, Number(maxUploadMb || 5)) * 1024 * 1024;
    if (file.size > maxBytes) {
      setUploadError(`File exceeds maximum size of ${maxUploadMb} MB.`);
      return;
    }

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
        kind,
      });
      onChange(res.file.url);
    } catch (err) {
      setUploadError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  async function handleRemoveMedia() {
    const current = String(value || '');
    onChange('');
    setUploadError('');
    if (current.startsWith('/uploads/') || current.includes('res.cloudinary.com')) {
      try {
        await api.deleteUpload({
          url: current,
          resourceType: field.uploadKind === 'document' ? 'raw' : 'image',
        });
      } catch {
        // Keep form cleared even if remote cleanup is unavailable
      }
    }
  }

  if (field.type === 'list') {
    const rows = Array.isArray(value) ? value : [];
    const subFields = field.itemFields || [];
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <label className="field-label" style={{ margin: 0 }}>{field.label}</label>
          <button
            type="button"
            className="btn btn--surface btn--xs"
            onClick={() => {
              const blank = {};
              subFields.forEach((sf) => {
                blank[sf.name] = '';
              });
              onChange([...rows, blank]);
            }}
          >
            <Icon name="add" size={14} />
            <span>Add Row</span>
          </button>
        </div>

        {rows.length === 0 ? (
          <p className="t-label-sm text-muted" style={{ margin: 0 }}>
            No entries added yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {rows.map((row, idx) => (
              <div
                key={idx}
                style={{
                  padding: 10,
                  borderRadius: 8,
                  border: '1px solid var(--outline)',
                  background: 'var(--surface)',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: 8,
                  alignItems: 'end',
                }}
              >
                {subFields.map((sf) => (
                  <div key={sf.name}>
                    <label className="field-label" style={{ fontSize: 11 }}>{sf.label}</label>
                    <input
                      type="text"
                      maxLength={sf.maxLength}
                      value={row?.[sf.name] ?? ''}
                      onChange={(e) => {
                        const copy = rows.map((r, rIdx) =>
                          rIdx === idx ? { ...r, [sf.name]: e.target.value } : r,
                        );
                        onChange(copy);
                      }}
                      className="field-input"
                    />
                  </div>
                ))}
                <div>
                  <button
                    type="button"
                    className="btn btn--surface btn--xs"
                    aria-label={`Remove row ${idx + 1}`}
                    onClick={() => onChange(rows.filter((_, rIdx) => rIdx !== idx))}
                  >
                    <Icon name="delete" size={14} />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const strLen = typeof value === 'string' ? value.length : 0;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <label className="field-label">
          {field.label}
          {field.required && <span className="text-orange"> *</span>}
        </label>
        {field.maxLength && (field.type === 'textarea' || strLen > field.maxLength * 0.75) && (
          <span className="t-label-sm text-muted tabular-nums">
            {strLen}/{field.maxLength}
          </span>
        )}
      </div>

      {field.type === 'textarea' ? (
        <textarea
          rows={3}
          required={field.required}
          maxLength={field.maxLength}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          className="field-textarea"
        />
      ) : field.type === 'select' ? (
        <select
          value={value ?? field.options?.[0] ?? ''}
          onChange={(e) => onChange(e.target.value)}
          className="field-select"
        >
          {(field.options || []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      ) : field.type === 'boolean' ? (
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', minHeight: 40 }}>
          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={(e) => onChange(e.target.checked)}
          />
          <span className="t-body-md">{field.checkboxLabel || 'Enabled'}</span>
        </label>
      ) : field.type === 'upload' && field.uploadKind !== 'document' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              type="text"
              required={field.required}
              maxLength={field.maxLength || 400}
              value={value ?? ''}
              onChange={(e) => onChange(e.target.value)}
              placeholder="/images/... or upload via Cloudinary/local"
              className="field-input"
              style={{ flex: 1, minWidth: 180 }}
            />
            {canUpload && (
              <label className="btn btn--surface btn--xs" style={{ cursor: 'pointer' }}>
                <Icon name="upload" size={14} />
                <span>{uploading ? 'Uploading...' : value ? 'Replace' : 'Upload Image'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleFilePick(e, 'image')}
                  disabled={uploading}
                  style={{ display: 'none' }}
                />
              </label>
            )}
            {value && (
              <button
                type="button"
                className="btn btn--surface btn--xs"
                onClick={handleRemoveMedia}
              >
                <Icon name="delete" size={14} />
                <span>Remove</span>
              </button>
            )}
          </div>
          {value && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img
                src={value}
                alt="Preview"
                style={{
                  width: 84,
                  height: 54,
                  objectFit: 'cover',
                  borderRadius: 6,
                  border: '1px solid var(--outline)',
                  background: 'var(--surface)',
                }}
              />
              <span className="t-label-sm text-muted">Max {maxUploadMb} MB • JPG, PNG, WebP</span>
            </div>
          )}
          {uploadError && <span className="field-error">{uploadError}</span>}
        </div>
      ) : field.type === 'upload' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              type="text"
              required={field.required}
              maxLength={field.maxLength || 400}
              value={value ?? ''}
              onChange={(e) => onChange(e.target.value)}
              placeholder="https://... or upload PDF circular"
              className="field-input"
              style={{ flex: 1, minWidth: 180 }}
            />
            {canUpload && (
              <label className="btn btn--surface btn--xs" style={{ cursor: 'pointer' }}>
                <Icon name="upload" size={14} />
                <span>{uploading ? 'Uploading...' : value ? 'Replace PDF' : 'Upload PDF'}</span>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => handleFilePick(e, 'document')}
                  disabled={uploading}
                  style={{ display: 'none' }}
                />
              </label>
            )}
            {value && (
              <button
                type="button"
                className="btn btn--surface btn--xs"
                onClick={handleRemoveMedia}
              >
                <Icon name="close" size={14} />
                <span>Clear</span>
              </button>
            )}
          </div>
          {uploadError && <span className="field-error">{uploadError}</span>}
        </div>
      ) : (
        <input
          type={
            field.type === 'number'
              ? 'number'
              : field.type === 'date'
                ? 'date'
                : field.format === 'email'
                  ? 'email'
                  : 'text'
          }
          required={field.required}
          maxLength={field.maxLength}
          min={field.min}
          max={field.max}
          value={value ?? ''}
          onChange={(e) =>
            onChange(
              field.type === 'number'
                ? e.target.value === ''
                  ? ''
                  : Number(e.target.value)
                : e.target.value,
            )
          }
          className="field-input"
        />
      )}
    </div>
  );
}

export default FieldControl;
