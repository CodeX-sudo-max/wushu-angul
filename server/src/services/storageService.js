import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';

const IMAGE_MIME_TYPES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

const DOCUMENT_MIME_TYPES = new Map([['application/pdf', '.pdf']]);

function matchesMagicBytes(mimeType, buffer) {
  if (!buffer || buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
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

export function isCloudinaryConfigured() {
  return Boolean(env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret);
}

export function getActiveStorageMode() {
  if (env.storageProvider === 'cloudinary' || isCloudinaryConfigured()) {
    return isCloudinaryConfigured() ? 'cloudinary' : 'cloudinary-unconfigured';
  }
  return 'local';
}

export function getOptimizedImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  if (
    url.includes('res.cloudinary.com') &&
    url.includes('/upload/') &&
    !url.includes('/upload/f_auto')
  ) {
    return url.replace('/upload/', '/upload/f_auto,q_auto,w_1600,c_limit/');
  }
  return url;
}

function buildCloudinarySignature(params, apiSecret) {
  const sorted = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return crypto.createHash('sha1').update(`${sorted}${apiSecret}`).digest('hex');
}

/**
 * Vendor-independent storage adapter (SOP 5e).
 * Verifies magic bytes + MIME type + max size, then uploads to Cloudinary when configured
 * (with automatic local disk fallback when credentials are not set).
 */
export async function validateUpload({ mimeType, buffer, kind = 'any' }, maxUploadMb = 5) {
  const allowedMap =
    kind === 'image'
      ? IMAGE_MIME_TYPES
      : kind === 'document'
        ? DOCUMENT_MIME_TYPES
        : new Map([...IMAGE_MIME_TYPES, ...DOCUMENT_MIME_TYPES]);

  const ext = allowedMap.get(mimeType);
  if (!ext) {
    const allowedText =
      kind === 'image'
        ? 'JPG, PNG, or WebP images'
        : kind === 'document'
          ? 'PDF documents'
          : 'JPG, PNG, WebP, or PDF';
    return { ok: false, error: `Unsupported file type. Allowed: ${allowedText}.` };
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

async function uploadToCloudinary({ buffer, mimeType, safeBase, isImage }) {
  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}`;
  const folder = env.cloudinaryFolder || 'wushu-angul';
  const signParams = { folder, public_id: publicId, timestamp };
  const signature = buildCloudinarySignature(signParams, env.cloudinaryApiSecret);

  const resourceType = isImage ? 'image' : 'raw';
  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(env.cloudinaryCloudName)}/${resourceType}/upload`;
  const form = new FormData();
  form.append('file', `data:${mimeType};base64,${buffer.toString('base64')}`);
  form.append('api_key', env.cloudinaryApiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('public_id', publicId);
  form.append('signature', signature);

  const res = await fetch(endpoint, { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.secure_url) {
    const err = new Error(data?.error?.message || 'Cloudinary upload failed.');
    err.status = 502;
    throw err;
  }

  return {
    fileId: data.public_id,
    publicId: data.public_id,
    resourceType,
    provider: 'cloudinary',
    mimeType,
    size: buffer.length,
    width: data.width || null,
    height: data.height || null,
    url: isImage ? getOptimizedImageUrl(data.secure_url) : data.secure_url,
    rawUrl: data.secure_url,
  };
}

export async function uploadFile({
  originalName,
  mimeType,
  buffer,
  maxUploadMb = 5,
  kind = 'any',
}) {
  const validation = await validateUpload({ mimeType, buffer, kind }, maxUploadMb);
  if (!validation.ok) {
    const err = new Error(validation.error);
    err.status = 400;
    throw err;
  }

  const safeBase =
    path
      .basename(originalName || 'asset', path.extname(originalName || ''))
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .slice(0, 40) || 'asset';

  const isImage = IMAGE_MIME_TYPES.has(mimeType);

  if (isCloudinaryConfigured()) {
    return uploadToCloudinary({ buffer, mimeType, safeBase, isImage });
  }

  await fs.mkdir(env.uploadDir, { recursive: true });
  const fileId = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}${validation.ext}`;
  const fullPath = path.join(env.uploadDir, fileId);
  await fs.writeFile(fullPath, buffer);

  return {
    fileId,
    publicId: '',
    resourceType: isImage ? 'image' : 'raw',
    provider: 'local',
    mimeType,
    size: buffer.length,
    url: getFileUrl(fileId),
  };
}

export async function deleteUploadedAsset({
  url = '',
  publicId = '',
  resourceType = 'image',
} = {}) {
  if (publicId && isCloudinaryConfigured()) {
    const timestamp = Math.floor(Date.now() / 1000);
    const signParams = { public_id: publicId, timestamp };
    const signature = buildCloudinarySignature(signParams, env.cloudinaryApiSecret);
    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(env.cloudinaryCloudName)}/${resourceType === 'raw' ? 'raw' : 'image'}/destroy`;
    const form = new FormData();
    form.append('public_id', publicId);
    form.append('api_key', env.cloudinaryApiKey);
    form.append('timestamp', String(timestamp));
    form.append('signature', signature);
    const res = await fetch(endpoint, { method: 'POST', body: form });
    const data = await res.json().catch(() => ({}));
    return {
      ok: res.ok && (data.result === 'ok' || data.result === 'not found'),
      provider: 'cloudinary',
    };
  }

  if (typeof url === 'string' && url.startsWith('/uploads/')) {
    const fileName = path.basename(url.slice('/uploads/'.length));
    if (!fileName || fileName.includes('..')) {
      return { ok: false, provider: 'local' };
    }
    const targetPath = path.resolve(env.uploadDir, fileName);
    const rootDir = path.resolve(env.uploadDir);
    if (!targetPath.startsWith(rootDir + path.sep)) {
      return { ok: false, provider: 'local' };
    }
    await fs.unlink(targetPath).catch(() => null);
    return { ok: true, provider: 'local' };
  }

  return { ok: true, provider: 'static-or-external' };
}

export function getFileUrl(fileIdOrUrl) {
  if (!fileIdOrUrl) return '';
  if (
    fileIdOrUrl.startsWith('http://') ||
    fileIdOrUrl.startsWith('https://') ||
    fileIdOrUrl.startsWith('/')
  ) {
    return fileIdOrUrl;
  }
  return `/uploads/${fileIdOrUrl}`;
}
