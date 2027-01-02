import crypto from 'node:crypto';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const EXPRESS_NAMED_PROXIES = new Set(['loopback', 'linklocal', 'uniquelocal']);
const MAX_TRUSTED_PROXY_HOPS = 5;

function isValidIpOrCidr(token) {
  if (!token) return false;
  const [ipPart, prefixPart] = token.split('/');
  const family = net.isIP(ipPart);
  if (!family) return false;
  if (prefixPart === undefined) return true;
  if (!/^\d+$/.test(prefixPart)) return false;
  const prefix = Number(prefixPart);
  return family === 4 ? prefix >= 0 && prefix <= 32 : prefix >= 0 && prefix <= 128;
}

export function parseTrustProxy(rawValue) {
  if (rawValue === undefined || rawValue === null) return false;
  const trimmed = String(rawValue).trim();
  if (!trimmed) return false;

  const lower = trimmed.toLowerCase();
  if (lower === 'false' || lower === 'off' || lower === 'no' || lower === '0') {
    return false;
  }

  if (/^[1-9]\d*$/.test(trimmed)) {
    const hops = Number(trimmed);
    if (hops > MAX_TRUSTED_PROXY_HOPS) {
      throw new Error(
        `Invalid TRUST_PROXY value "${trimmed}": hop count must be between 1 and ${MAX_TRUSTED_PROXY_HOPS}.`,
      );
    }
    return hops;
  }

  const parts = trimmed
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (
    parts.length > 0 &&
    parts.every((p) => EXPRESS_NAMED_PROXIES.has(p.toLowerCase()) || isValidIpOrCidr(p))
  ) {
    const normalized = parts.map((p) =>
      EXPRESS_NAMED_PROXIES.has(p.toLowerCase()) ? p.toLowerCase() : p,
    );
    return normalized.length === 1 ? normalized[0] : normalized;
  }

  throw new Error(
    `Invalid TRUST_PROXY value "${trimmed}". Use false, a hop count (1-${MAX_TRUSTED_PROXY_HOPS}), loopback/linklocal/uniquelocal, or comma-separated IP/CIDR addresses.`,
  );
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.join(serverRoot, '.env') });

const isProduction = process.env.NODE_ENV === 'production';
const rawAuthSecret = process.env.AUTH_SECRET || process.env.JWT_SECRET;
const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD || '';

export function validateProductionEnv(config = {}) {
  const prod = config.isProduction !== undefined ? Boolean(config.isProduction) : isProduction;
  if (!prod) return;

  const secret = config.authSecret !== undefined ? config.authSecret : rawAuthSecret;
  if (!secret) {
    throw new Error('AUTH_SECRET is required in production');
  }

  const email = (config.adminEmail !== undefined ? config.adminEmail : adminEmail)
    .trim()
    .toLowerCase();
  const password = config.adminPassword !== undefined ? config.adminPassword : adminPassword;
  if (!email || !String(password).trim()) {
    throw new Error(
      'ADMIN_EMAIL and ADMIN_PASSWORD are required in production and must not be empty.',
    );
  }
}

validateProductionEnv();

const ephemSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  port: Number(process.env.PORT || 4000),
  // Support existing .env typo MONDODB_URI alongside standard MONGODB_URI
  mongoUri: process.env.MONGODB_URI || process.env.MONDODB_URI || '',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  authSecret: rawAuthSecret || ephemSecret,
  adminEmail,
  adminPassword,
  cookieName: process.env.AUTH_COOKIE_NAME || 'awa_session',
  sessionTtlMs: Number(process.env.SESSION_TTL_MS || 12 * 60 * 60 * 1000),
  inactivityTtlMs: Number(process.env.INACTIVITY_TTL_MS || 2 * 60 * 60 * 1000),
  storageProvider: process.env.STORAGE_PROVIDER || 'local',
  cloudinaryCloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
  cloudinaryApiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
  cloudinaryApiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
  cloudinaryFolder: (process.env.CLOUDINARY_FOLDER || 'wushu-angul').trim(),
  emailProvider: process.env.EMAIL_PROVIDER || 'local',
  seedDemoContent: process.env.SEED_DEMO_CONTENT === 'true' && !isProduction,
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
  uploadDir: path.join(serverRoot, 'uploads'),
  dataFile: path.join(serverRoot, 'data', 'db.json'),
};
