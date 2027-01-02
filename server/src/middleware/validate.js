const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_10_REGEX = /^\d{10}$/;
const DIGITS_ONLY_REGEX = /^\d+$/;
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function cleanString(value, { maxLength = 2000 } = {}) {
  if (value === null || value === undefined) return '';
  return String(value).trim().slice(0, maxLength);
}

export function isValidEmail(email) {
  return EMAIL_REGEX.test(cleanString(email, { maxLength: 160 }));
}

export function isValidPhone10(phone) {
  return PHONE_10_REGEX.test(cleanString(phone, { maxLength: 20 }));
}

export function isDigitsOnly(value) {
  const cleaned = cleanString(value, { maxLength: 40 });
  return cleaned === '' || DIGITS_ONLY_REGEX.test(cleaned);
}

export function isValidHexColor(color) {
  return HEX_COLOR_REGEX.test(cleanString(color, { maxLength: 12 }));
}

export function isValidIsoDate(value) {
  return ISO_DATE_REGEX.test(cleanString(value, { maxLength: 20 }));
}

export function validateStrongPassword(password) {
  const value = String(password || '');
  if (value.length < 8 || value.length > 128) {
    return 'Password must be between 8 and 128 characters.';
  }
  if (
    !/[A-Z]/.test(value) ||
    !/[a-z]/.test(value) ||
    !/\d/.test(value) ||
    !/[^A-Za-z0-9]/.test(value)
  ) {
    return 'Password must include uppercase, lowercase, number, and special character.';
  }
  return '';
}

export function isValidHttpOrLocalUrl(url) {
  if (url === null || url === undefined) return true;
  const trimmed = String(url).trim();
  if (!trimmed) return true;
  if (trimmed.length > 500) return false;
  if (trimmed.startsWith('#')) return true;
  if (trimmed.startsWith('/')) {
    if (trimmed[1] === '/' || trimmed[1] === '\\') return false;
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateRequiredFields(body, fields) {
  const errors = {};
  for (const field of fields) {
    const val = body?.[field];
    if (val === undefined || val === null || String(val).trim() === '') {
      errors[field] = `${field} is required.`;
    }
  }
  return errors;
}

export function pickAllowedFields(body, allowedFields) {
  const picked = {};
  if (!body || typeof body !== 'object') return picked;
  for (const key of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined) {
      picked[key] = body[key];
    }
  }
  return picked;
}
