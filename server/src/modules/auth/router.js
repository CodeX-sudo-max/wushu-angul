import express from 'express';
import bcrypt from 'bcryptjs';
import { requireAuth } from '../../middleware/permissions.js';
import { cleanString, isValidEmail } from '../../middleware/validate.js';

export function createAuthRouter({ store, sessionManager, auditService, loginRateLimiter }) {
  const router = express.Router();

  router.post('/login', loginRateLimiter, async (req, res, next) => {
    try {
      const email = cleanString(req.body?.email, { maxLength: 160 }).toLowerCase();
      const password = String(req.body?.password || '');

      if (!isValidEmail(email) || !password) {
        return res.status(400).json({ error: 'Valid email and password are required.' });
      }

      const rawUser = await store.findUserByEmail(email);
      if (!rawUser || !rawUser.isActive) {
        await auditService.record({
          req,
          actor: { id: rawUser?.id || 'anonymous', email, roleName: 'Visitor' },
          action: 'auth.login',
          resourceType: 'session',
          summary: `Failed login attempt for ${email}`,
          status: 'failure',
        });
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const matches = await bcrypt.compare(password, rawUser.passwordHash);
      if (!matches) {
        await auditService.record({
          req,
          actor: { id: rawUser.id, email: rawUser.email, roleName: 'Unknown' },
          action: 'auth.login',
          resourceType: 'session',
          summary: `Invalid password attempt for ${email}`,
          status: 'failure',
        });
        return res.status(401).json({ error: 'Invalid email or password.' });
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
    } catch (error) {
      return next(error);
    }
  });

  router.post('/logout', async (req, res, next) => {
    try {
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
    } catch (error) {
      return next(error);
    }
  });

  router.get('/me', (req, res) => {
    res.json({ user: req.user || null });
  });

  router.post('/change-password', requireAuth, async (req, res, next) => {
    try {
      const currentPassword = String(req.body?.currentPassword || '');
      const newPassword = String(req.body?.newPassword || '');

      if (!currentPassword || newPassword.length < 8) {
        return res.status(400).json({
          error: 'Current password and a new password of at least 8 characters are required.',
        });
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
      await store.updateUser(req.user.id, { passwordHash, passwordChangedAt });

      // SOP 5b: end all existing sessions when a password changes, then issue a fresh cookie for this session.
      await sessionManager.invalidateUserSessions(req.user.id);
      await sessionManager.issueSessionCookie(res, req.user.id);

      await auditService.record({
        req,
        actor: req.user,
        action: 'auth.password_change',
        resourceType: 'user',
        resourceId: req.user.id,
        summary: `Password changed for ${req.user.email}`,
      });

      return res.json({ ok: true });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
