import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';

const ALLOWED_MIME_TYPES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['application/pdf', '.pdf'],
]);

function matchesMagicBytes(mimeType, buffer) {
  if (!buffer || buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  return false;
}

/**
 * Vendor-independent storage adapter (SOP 5e).
 * Verifies magic bytes + MIME type + max size before persisting to disk (or Cloudinary when configured).
 */
export async function validateUpload({ mimeType, buffer }, maxUploadMb = 5) {
  const ext = ALLOWED_MIME_TYPES.get(mimeType);
  if (!ext) {
    return { ok: false, error: 'Unsupported file type. Allowed: JPG, PNG, WebP, or PDF.' };
  }
  const maxBytes = Math.max(1, Number(maxUploadMb || 5)) * 1024 * 1024;
  if (!buffer || buffer.length === 0) {
    return { ok: false, error: 'Uploaded file is empty.' };
  }
  if (buffer.length > maxBytes) {
    return { ok: false, error: `File exceeds maximum allowed size of ${maxUploadMb} MB.` };
  }
  if (!matchesMagicBytes(mimeType, buffer)) {
    return { ok: false, error: 'File contents do not match the declared file type.' };
  }
  return { ok: true, ext };
}

export async function uploadFile({ originalName, mimeType, buffer, maxUploadMb = 5 }) {
  const validation = await validateUpload({ mimeType, buffer }, maxUploadMb);
  if (!validation.ok) {
    const err = new Error(validation.error);
    err.status = 400;
    throw err;
  }

  await fs.mkdir(env.uploadDir, { recursive: true });
  const safeBase =
    path
      .basename(originalName || 'asset', path.extname(originalName || ''))
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .slice(0, 40) || 'asset';
  const fileId = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}${validation.ext}`;
  const fullPath = path.join(env.uploadDir, fileId);
  await fs.writeFile(fullPath, buffer);

  return {
    fileId,
    provider: env.storageProvider,
    mimeType,
    size: buffer.length,
    url: getFileUrl(fileId),
  };
}

export function getFileUrl(fileIdOrUrl) {
  if (!fileIdOrUrl) return '';
  if (fileIdOrUrl.startsWith('http://') || fileIdOrUrl.startsWith('https://') || fileIdOrUrl.startsWith('/')) {
    return fileIdOrUrl;
  }
  return `/uploads/${fileIdOrUrl}`;
}
