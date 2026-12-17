import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.join(serverRoot, '.env') });

const isProduction = process.env.NODE_ENV === 'production';
const rawAuthSecret = process.env.AUTH_SECRET || process.env.JWT_SECRET;

if (isProduction && !rawAuthSecret) {
  throw new Error('AUTH_SECRET is required in production');
}

const ephemSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  port: Number(process.env.PORT || 4000),
  // Support existing .env typo MONDODB_URI alongside standard MONGODB_URI
  mongoUri: process.env.MONGODB_URI || process.env.MONDODB_URI || '',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  authSecret: rawAuthSecret || ephemSecret,
  cookieName: process.env.AUTH_COOKIE_NAME || 'awa_session',
  sessionTtlMs: Number(process.env.SESSION_TTL_MS || 12 * 60 * 60 * 1000),
  inactivityTtlMs: Number(process.env.INACTIVITY_TTL_MS || 2 * 60 * 60 * 1000),
  storageProvider: process.env.STORAGE_PROVIDER || 'local',
  emailProvider: process.env.EMAIL_PROVIDER || 'local',
  seedDemoContent: process.env.SEED_DEMO_CONTENT === 'true' && !isProduction,
  uploadDir: path.join(serverRoot, 'uploads'),
  dataFile: path.join(serverRoot, 'data', 'db.json'),
};
