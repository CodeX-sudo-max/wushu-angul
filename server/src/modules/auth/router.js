import crypto from 'node:crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import { requireAuth } from '../../middleware/permissions.js';
import { createKeyedLimiter, getClientIp } from '../../middleware/rateLimit.js';
import { cleanString, isValidEmail, validateStrongPassword } from '../../middleware/validate.js';
import { sendEmail } from '../../services/emailService.js';

const MAX_FAILED_LOGINS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

export function createAuthRouter({
  store,
  sessionManager,
  auditService,
  ipLoginLimiter: providedIpLimiter,
  emailLoginLimiter: providedEmailLimiter,
  authRecoveryLimiter,
  loginRateLimiter,
}) {
  const router = express.Router();
  const ipLoginLimiter =
    providedIpLimiter || createKeyedLimiter({ windowMs: LOCK_DURATION_MS, max: 20 });
  const emailLoginLimiter =
    providedEmailLimiter || createKeyedLimiter({ windowMs: LOCK_DURATION_MS, max: 10 });
  const recoveryLimiter = authRecoveryLimiter || loginRateLimiter || ((_req, _res, next) => next());

  router.post('/login', async (req, res) => {
    const email = cleanString(req.body?.email, { maxLength: 160 }).toLowerCase();
    const password = String(req.body?.password || '');
    const clientIp = getClientIp(req);

    if (!isValidEmail(email) || !password) {
      if (ipLoginLimiter.isBlocked(clientIp)) {
        return res.status(429).json({
          error: 'Too many failed login attempts. Please wait 15 minutes and try again.',
        });
      }
      return res.status(400).json({ error: 'Valid email and password are required.' });
    }

    if (emailLoginLimiter.isBlocked(email)) {
      await auditService.record({
        req,
        actor: { id: 'anonymous', email, roleName: 'Visitor' },
        action: 'auth.login',
        resourceType: 'session',
        summary: `Per-email rate limit reached for ${email}`,
        status: 'failure',
      });
      return res.status(429).json({
        error: 'Too many failed login attempts. Please wait 15 minutes and try again.',
      });
    }

    const rawUser = await store.findUserByEmail(email);
    if (
      rawUser &&
      rawUser.isActive &&
      rawUser.lockUntil &&
      Date.parse(rawUser.lockUntil) > Date.now()
    ) {
      emailLoginLimiter.recordFailure(email);
      ipLoginLimiter.recordFailure(clientIp);
      await auditService.record({
        req,
        actor: { id: rawUser.id, email: rawUser.email, roleName: 'Staff' },
        action: 'auth.login',
        resourceType: 'session',
        summary: `Locked login attempt for ${email}`,
        status: 'failure',
      });
      return res.status(429).json({
        error: 'Too many failed login attempts. Please wait 15 minutes and try again.',
      });
    }

    const matches =
      rawUser && rawUser.isActive ? await bcrypt.compare(password, rawUser.passwordHash) : false;

    if (!matches) {
      const ipWasBlocked = ipLoginLimiter.isBlocked(clientIp);
      emailLoginLimiter.recordFailure(email);
      ipLoginLimiter.recordFailure(clientIp);

      let accountLocked = false;
      if (rawUser && rawUser.isActive) {
        const nextCount = Number(rawUser.failedLoginCount || 0) + 1;
        const lockUntil =
          nextCount >= MAX_FAILED_LOGINS
            ? new Date(Date.now() + LOCK_DURATION_MS).toISOString()
            : '';
        accountLocked = Boolean(lockUntil);
        await store.updateUser(rawUser.id, { failedLoginCount: nextCount, lockUntil });
      }

      await auditService.record({
        req,
        actor: {
          id: rawUser?.id || 'anonymous',
          email,
          roleName: rawUser ? 'Unknown' : 'Visitor',
        },
        action: 'auth.login',
        resourceType: 'session',
        summary: `Failed login attempt for ${email}`,
        status: 'failure',
      });

      if (accountLocked || ipWasBlocked) {
        return res.status(429).json({
          error: 'Too many failed login attempts. Please wait 15 minutes and try again.',
        });
      }
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    emailLoginLimiter.reset(email);
    if (rawUser.failedLoginCount || rawUser.lockUntil) {
      await store.updateUser(rawUser.id, { failedLoginCount: 0, lockUntil: '' });
    }

    await sessionManager.issueSessionCookie(res, rawUser.id);
    const user = await store.getUserWithPermissions(rawUser.id);

    await auditService.record({
      req,
      actor: user,
      action: 'auth.login',
      resourceType: 'session',
      resourceId: user.id,
      summary: `User ${user.email} signed in`,
      status: 'success',
    });

    return res.json({ user });
  });

  router.post('/logout', async (req, res) => {
    const actor = req.user;
    await sessionManager.clearSessionCookie(res, req.sessionId);
    if (actor) {
      await auditService.record({
        req,
        actor,
        action: 'auth.logout',
        resourceType: 'session',
        resourceId: actor.id,
        summary: `User ${actor.email} signed out`,
      });
    }
    return res.json({ ok: true });
  });

  router.get('/me', (req, res) => {
    res.json({ user: req.user || null });
  });

  router.post('/change-password', requireAuth, async (req, res) => {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    const hasConfirm = Object.prototype.hasOwnProperty.call(req.body || {}, 'confirmPassword');
    const confirmPassword = String(req.body?.confirmPassword || '');

    if (!currentPassword) {
      return res.status(400).json({ error: 'Current password is required.' });
    }
    const strengthError = validateStrongPassword(newPassword);
    if (strengthError) {
      return res.status(400).json({ error: strengthError });
    }
    if (hasConfirm && newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'New password and confirmation do not match.' });
    }

    const rawUser = await store.findUserByEmail(req.user.email);
    const matches = rawUser && (await bcrypt.compare(currentPassword, rawUser.passwordHash));
    if (!matches) {
      await auditService.record({
        req,
        actor: req.user,
        action: 'auth.password_change',
        resourceType: 'user',
        resourceId: req.user.id,
        summary: 'Failed password change attempt',
        status: 'failure',
      });
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    const passwordChangedAt = new Date().toISOString();
    await store.updateUser(req.user.id, {
      passwordHash,
      mustChangePassword: false,
      passwordChangedAt,
      resetTokenHash: '',
      resetTokenExpiresAt: '',
    });

    // End all existing sessions when a password changes, then issue a fresh cookie for this session.
    await sessionManager.invalidateUserSessions(req.user.id);
    await sessionManager.issueSessionCookie(res, req.user.id);
    const updatedUser = await store.getUserWithPermissions(req.user.id);

    await auditService.record({
      req,
      actor: req.user,
      action: 'auth.password_change',
      resourceType: 'user',
      resourceId: req.user.id,
      summary: `Password changed for ${req.user.email}`,
    });

    return res.json({ ok: true, user: updatedUser });
  });

  router.post('/forgot-password', recoveryLimiter, async (req, res) => {
    const email = cleanString(req.body?.email, { maxLength: 160 }).toLowerCase();
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }

    const rawUser = await store.findUserByEmail(email);
    if (rawUser && rawUser.isActive) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const resetTokenHash = sha256(rawToken);
      const resetTokenExpiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString();

      await store.updateUser(rawUser.id, { resetTokenHash, resetTokenExpiresAt });

      await sendEmail({
        to: rawUser.email,
        subject: 'Password recovery instructions — Angul Wushu Association',
        text: `A password recovery request was received for your staff account. Use this one-time reset token within 30 minutes: ${rawToken}`,
      });

      await auditService.record({
        req,
        actor: { id: rawUser.id, email: rawUser.email, roleName: 'Staff' },
        action: 'auth.password_reset_request',
        resourceType: 'user',
        resourceId: rawUser.id,
        summary: `Password reset requested for ${rawUser.email}`,
      });
    }

    return res.json({
      ok: true,
      message:
        'If an active staff account matches that email, recovery instructions have been sent. You may also contact your Platform Admin for assistance.',
    });
  });

  router.post('/reset-password', recoveryLimiter, async (req, res) => {
    const token = cleanString(req.body?.token, { maxLength: 200 });
    const newPassword = String(req.body?.newPassword || '');
    const hasConfirm = Object.prototype.hasOwnProperty.call(req.body || {}, 'confirmPassword');
    const confirmPassword = String(req.body?.confirmPassword || '');

    if (!token) {
      return res.status(400).json({ error: 'Reset token is required.' });
    }
    const strengthError = validateStrongPassword(newPassword);
    if (strengthError) {
      return res.status(400).json({ error: strengthError });
    }
    if (hasConfirm && newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    const rawUser = await store.findUserByResetTokenHash(sha256(token));
    if (!rawUser || !rawUser.isActive) {
      return res.status(400).json({ error: 'Reset token is invalid or has expired.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    const passwordChangedAt = new Date().toISOString();
    await store.updateUser(rawUser.id, {
      passwordHash,
      mustChangePassword: false,
      passwordChangedAt,
      failedLoginCount: 0,
      lockUntil: '',
      resetTokenHash: '',
      resetTokenExpiresAt: '',
    });
    await sessionManager.invalidateUserSessions(rawUser.id);

    await auditService.record({
      req,
      actor: { id: rawUser.id, email: rawUser.email, roleName: 'Staff' },
      action: 'auth.password_reset_complete',
      resourceType: 'user',
      resourceId: rawUser.id,
      summary: `Completed password reset for ${rawUser.email}`,
    });

    return res.json({
      ok: true,
      message: 'Password reset successful. Please sign in with your new password.',
    });
  });

  return router;
}
