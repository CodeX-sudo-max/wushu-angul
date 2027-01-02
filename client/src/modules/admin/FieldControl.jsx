import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api } from '../../services/api.js';
import ListFieldControl from './ListFieldControl.jsx';

function FieldControl({
  field,
  value,
  onChange,
  canUpload,
  maxUploadMb = 5,
  relatedCollections = {},
  onRetryRelated,
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const inputId = `field-${field.name}`;

  async function handleFilePick(e, kind) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError('');
    const isImageUpload = field.type === 'upload' && field.uploadKind !== 'document';
    const isDocUpload = field.type === 'upload' && field.uploadKind === 'document';
    const allowedImages = ['image/jpeg', 'image/png', 'image/webp'];
    const allowedDocs = ['application/pdf'];
    const allowed = isImageUpload
      ? allowedImages
      : isDocUpload
        ? allowedDocs
        : [...allowedImages, ...allowedDocs];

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
    return <ListFieldControl field={field} value={value} onChange={onChange} />;
  }

  const strLen = typeof value === 'string' ? value.length : 0;

  return (
    <div>
      <div
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}
      >
        <label htmlFor={inputId} className="field-label">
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
          id={inputId}
          rows={3}
          required={field.required}
          maxLength={field.maxLength}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          className="field-textarea"
        />
      ) : field.type === 'select' && field.optionsCollection ? (
        (() => {
          const rel = relatedCollections?.[field.optionsCollection] || {};
          const options = rel.items || [];
          const hasMissingValue =
            Boolean(value) &&
            !rel.loading &&
            !rel.error &&
            !options.some((opt) => opt.id === value);
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <select
                id={inputId}
                value={value ?? ''}
                disabled={Boolean(rel.loading) && options.length === 0}
                onChange={(e) => onChange(e.target.value)}
                className="field-select"
              >
                <option value="">
                  {rel.loading && options.length === 0
                    ? 'Loading albums...'
                    : options.length === 0
                      ? 'None (No albums available)'
                      : 'None (No linked album)'}
                </option>
                {hasMissingValue && (
                  <option value={value} disabled>
                    Unavailable album ({value})
                  </option>
                )}
                {options.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.title || opt.label || opt.name || opt.id}
                  </option>
                ))}
              </select>
              {rel.loading && <span className="t-label-sm text-muted">Loading albums...</span>}
              {rel.error && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className="field-error">Failed to load albums: {rel.error}</span>
                  {onRetryRelated && (
                    <button
                      type="button"
                      className="btn btn--surface btn--xs"
                      onClick={() => onRetryRelated(field.optionsCollection)}
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}
              {!rel.loading && !rel.error && options.length === 0 && (
                <span className="t-label-sm text-muted">
                  No albums available yet. Create one in Gallery — Albums or leave unlinked.
                </span>
              )}
              {hasMissingValue && (
                <span className="field-error">
                  Selected album is no longer available. Choose a valid album or None.
                </span>
              )}
            </div>
          );
        })()
      ) : field.type === 'select' ? (
        <select
          id={inputId}
          value={value ?? field.options?.[0] ?? ''}
          onChange={(e) => onChange(e.target.value)}
          className="field-select"
        >
          {(field.options || []).map((opt) => (
            <option key={opt} value={opt}>
              {field.optionLabels?.[opt] || opt}
            </option>
          ))}
        </select>
      ) : field.type === 'boolean' ? (
        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            cursor: 'pointer',
            minHeight: 40,
          }}
        >
          <input
            id={inputId}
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
              id={inputId}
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
              id={inputId}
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
          id={inputId}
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
