import crypto from 'node:crypto';
import { env } from '../config/env.js';

function sign(payloadB64) {
  return crypto.createHmac('sha256', env.authSecret).update(payloadB64).digest('base64url');
}

function parseCookies(cookieHeader = '') {
  const result = {};
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) result[key] = decodeURIComponent(val);
  }
  return result;
}

export function createSessionManager(store) {
  async function issueSessionCookie(res, userId) {
    const now = Date.now();
    const sid = crypto.randomBytes(16).toString('hex');
    await store.saveSession(sid, { userId, issuedAt: now, lastActivityAt: now });

    const payloadB64 = Buffer.from(JSON.stringify({ sid, userId, issuedAt: now })).toString(
      'base64url',
    );
    const token = `${payloadB64}.${sign(payloadB64)}`;

    res.cookie(env.cookieName, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.isProduction,
      maxAge: env.sessionTtlMs,
      path: '/',
    });

    return sid;
  }

  async function clearSessionCookie(res, sid) {
    if (sid) await store.deleteSession(sid);
    res.clearCookie(env.cookieName, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.isProduction,
      path: '/',
    });
  }

  async function invalidateUserSessions(userId) {
    await store.deleteUserSessions(userId);
  }

  async function authenticate(req, res, next) {
    try {
      const cookies = parseCookies(req.headers.cookie);
      const token = cookies[env.cookieName];
      if (!token) {
        req.user = null;
        return next();
      }

      const [payloadB64, signature] = token.split('.');
      if (!payloadB64 || !signature) {
        req.user = null;
        return next();
      }

      const expectedSig = sign(payloadB64);
      const a = Buffer.from(signature);
      const b = Buffer.from(expectedSig);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        await clearSessionCookie(res);
        req.user = null;
        return next();
      }

      const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
      const session = await store.getSession(parsed.sid);
      const now = Date.now();

      if (!session || session.userId !== parsed.userId) {
        await clearSessionCookie(res);
        req.user = null;
        return next();
      }

      if (
        now - session.issuedAt > env.sessionTtlMs ||
        now - session.lastActivityAt > env.inactivityTtlMs
      ) {
        await clearSessionCookie(res, parsed.sid);
        req.user = null;
        return next();
      }

      const user = await store.getUserWithPermissions(parsed.userId);
      if (!user || !user.isActive) {
        await clearSessionCookie(res, parsed.sid);
        req.user = null;
        return next();
      }

      const changedMs = user.passwordChangedAt ? Date.parse(user.passwordChangedAt) : 0;
      if (changedMs && parsed.issuedAt < changedMs) {
        await clearSessionCookie(res, parsed.sid);
        req.user = null;
        return next();
      }

      await store.saveSession(parsed.sid, { ...session, lastActivityAt: now });
      req.user = user;
      req.sessionId = parsed.sid;
      return next();
    } catch {
      req.user = null;
      return next();
    }
  }

  return {
    authenticate,
    issueSessionCookie,
    clearSessionCookie,
    invalidateUserSessions,
  };
}
