import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { parseTrustProxy, validateProductionEnv } from '../src/config/env.js';
import { createStore } from '../src/data/store.js';
import { getRecentEmails } from '../src/services/emailService.js';
import { closeTestServer, loginAs, request, startTestServer } from './helpers.js';

describe('Auth & Startup Security', () => {
  let ctx;

  before(async () => {
    ctx = await startTestServer();
  });

  after(async () => {
    await closeTestServer(ctx.server);
  });

  it('rejects bad credentials and logs failed + successful logins in audit log', async () => {
    const bad = await request(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@angulwushu.org', password: 'wrong' },
    });
    assert.equal(bad.status, 401);

    const { cookie } = await loginAs(ctx.baseUrl, 'platform@angulwushu.org');
    const logs = await request(ctx.baseUrl, '/api/admin/audit-logs', { cookie });
    assert.equal(logs.status, 200);
    assert.ok(logs.json.logs.some((l) => l.action === 'auth.login' && l.status === 'failure'));
    assert.ok(logs.json.logs.some((l) => l.action === 'auth.login' && l.status === 'success'));
  });

  it('clears sessions on logout and account deactivation', async () => {
    const platform = await loginAs(ctx.baseUrl, 'platform@angulwushu.org');
    const coach = await loginAs(ctx.baseUrl, 'coach@angulwushu.org');

    const logoutRes = await request(ctx.baseUrl, '/api/auth/logout', {
      method: 'POST',
      cookie: coach.cookie,
    });
    assert.equal(logoutRes.status, 200);
    const meAfterLogout = await request(ctx.baseUrl, '/api/auth/me', { cookie: coach.cookie });
    assert.equal(meAfterLogout.json.user, null);

    const helper = await loginAs(ctx.baseUrl, 'office@angulwushu.org');
    await request(ctx.baseUrl, '/api/admin/users/user-office-helper', {
      method: 'PATCH',
      cookie: platform.cookie,
      body: { isActive: false },
    });
    const meDeactivated = await request(ctx.baseUrl, '/api/auth/me', { cookie: helper.cookie });
    assert.equal(meDeactivated.json.user, null);
  });

  it('invalidates existing sessions on password change and counts only failed logins against IP limit', async () => {
    const limited = await startTestServer({ loginRateMax: 2 });
    try {
      const { cookie: oldCookie } = await loginAs(limited.baseUrl, 'coach@angulwushu.org');
      const changeRes = await request(limited.baseUrl, '/api/auth/change-password', {
        method: 'POST',
        cookie: oldCookie,
        body: { currentPassword: 'TestPassword@123', newPassword: 'NewPassword@456' },
      });
      assert.equal(changeRes.status, 200);

      const meOld = await request(limited.baseUrl, '/api/auth/me', { cookie: oldCookie });
      assert.equal(meOld.json.user, null);

      const newCookie = changeRes.setCookie.split(';')[0];
      const meNew = await request(limited.baseUrl, '/api/auth/me', { cookie: newCookie });
      assert.equal(meNew.json.user.email, 'coach@angulwushu.org');

      // Repeated valid logins do not count toward IP failure limit
      for (let i = 0; i < 3; i++) {
        const okLogin = await request(limited.baseUrl, '/api/auth/login', {
          method: 'POST',
          body: { email: 'coach@angulwushu.org', password: 'NewPassword@456' },
        });
        assert.equal(okLogin.status, 200);
      }

      // 2 failed attempts from this IP allowed; 3rd failed attempt is rate-limited (429)
      for (let i = 0; i < 2; i++) {
        const failLogin = await request(limited.baseUrl, '/api/auth/login', {
          method: 'POST',
          body: { email: `nobody${i}@example.com`, password: 'WrongPassword!1' },
        });
        assert.equal(failLogin.status, 401);
      }

      const hitIpLimit = await request(limited.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'nobody3@example.com', password: 'WrongPassword!1' },
      });
      assert.equal(hitIpLimit.status, 429);
    } finally {
      await closeTestServer(limited.server);
    }
  });

  it('supports forgot-password recovery tokens and locks account after 5 failed attempts', async () => {
    const forgotRes = await request(ctx.baseUrl, '/api/auth/forgot-password', {
      method: 'POST',
      body: { email: 'coach@angulwushu.org' },
    });
    assert.equal(forgotRes.status, 200);

    const emails = getRecentEmails();
    const resetMail = [...emails].reverse().find((e) => e.to === 'coach@angulwushu.org');
    assert.ok(resetMail);
    const tokenMatch = resetMail.text.match(/([a-f0-9]{64})/);
    assert.ok(tokenMatch);

    const resetRes = await request(ctx.baseUrl, '/api/auth/reset-password', {
      method: 'POST',
      body: {
        token: tokenMatch[1],
        newPassword: 'ResetSuccess@2026',
        confirmPassword: 'ResetSuccess@2026',
      },
    });
    assert.equal(resetRes.status, 200);

    await loginAs(ctx.baseUrl, 'coach@angulwushu.org', 'ResetSuccess@2026');

    for (let i = 0; i < 4; i++) {
      const fail = await request(ctx.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'coach@angulwushu.org', password: 'WrongPassword!1' },
      });
      assert.equal(fail.status, 401);
    }
    const fifthFail = await request(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'coach@angulwushu.org', password: 'WrongPassword!1' },
    });
    assert.equal(fifthFail.status, 429);
  });

  it('enforces production admin credentials on startup and isolates dev demo accounts', async () => {
    assert.throws(
      () =>
        validateProductionEnv({
          isProduction: true,
          authSecret: 'secret-value',
          adminEmail: '',
          adminPassword: '',
        }),
      /ADMIN_EMAIL and ADMIN_PASSWORD are required in production/i,
    );

    const serverDir = path.resolve(import.meta.dirname, '..');
    const failBoot = spawnSync(process.execPath, ['src/index.js'], {
      cwd: serverDir,
      env: {
        ...process.env,
        NODE_ENV: 'production',
        AUTH_SECRET: 'test-prod-auth-secret-long-enough',
        ADMIN_EMAIL: '',
        ADMIN_PASSWORD: '',
        MONGODB_URI: '',
      },
      encoding: 'utf8',
    });
    assert.notEqual(failBoot.status, 0);
    assert.match(failBoot.stderr, /ADMIN_EMAIL and ADMIN_PASSWORD are required in production/i);

    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'wushu-prod-seed-'));
    const tmpDataFile = path.join(tmpDir, 'db.json');
    let prodServer;
    let mongod;
    try {
      const prodEmail = 'prod-admin@example.com';
      const prodPassword = 'ProdSecret#2026!';

      // Production without MongoDB must refuse to initialize JSON fallback
      const blockedProdStore = createStore({
        nodeEnv: 'production',
        adminEmail: prodEmail,
        adminPassword: prodPassword,
        dataFile: tmpDataFile,
        isDbConnected: () => false,
      });
      await assert.rejects(
        () => blockedProdStore.init(),
        /JSON file storage is restricted to development and test environments/i,
      );

      // Production with live MongoDB seeds exactly 1 Platform Admin idempotently
      mongod = await MongoMemoryServer.create();
      const connected = await connectDB(mongod.getUri(), { isProduction: true });
      assert.equal(connected, true);

      const store1 = createStore({
        nodeEnv: 'production',
        adminEmail: prodEmail,
        adminPassword: prodPassword,
        dataFile: tmpDataFile,
      });
      await store1.init();

      const bootApp1 = createApp({ store: store1, rateWindowMs: 60_000, loginRateMax: 50 });
      prodServer = http.createServer(bootApp1.app);
      await new Promise((resolve) => prodServer.listen(0, '127.0.0.1', resolve));
      const prodBaseUrl = `http://127.0.0.1:${prodServer.address().port}`;

      const prodLogin = await loginAs(prodBaseUrl, prodEmail, prodPassword);
      assert.equal(prodLogin.user.roleId, 'role-platform-admin');

      const usersRes = await request(prodBaseUrl, '/api/admin/users', { cookie: prodLogin.cookie });
      assert.equal(usersRes.status, 200);
      assert.equal(usersRes.json.users.length, 1);

      const store2 = createStore({
        nodeEnv: 'production',
        adminEmail: prodEmail,
        adminPassword: prodPassword,
        dataFile: tmpDataFile,
      });
      const state2 = await store2.init();
      assert.equal(state2.users.length, 1);

      await mongoose.disconnect();
      await mongod.stop();
      mongod = null;

      // Even outside production, non-demo mode builds 1 Platform Admin from ADMIN_EMAIL/ADMIN_PASSWORD
      // and throws if missing when users collection is empty, while allowing non-empty stores.
      const devTmpFile = path.join(tmpDir, 'dev-empty-db.json');
      const emptyDevStore = createStore({
        nodeEnv: 'development',
        seedDemoContent: false,
        adminEmail: '',
        adminPassword: '',
        dataFile: devTmpFile,
      });
      await assert.rejects(
        () => emptyDevStore.init(),
        /ADMIN_EMAIL and ADMIN_PASSWORD are required when the users collection is empty/i,
      );

      const seededDevStore = createStore({
        nodeEnv: 'development',
        seedDemoContent: false,
        adminEmail: 'dev-root@angulwushu.org',
        adminPassword: 'DevRootPass!2026',
        dataFile: devTmpFile,
      });
      const seededDevState = await seededDevStore.init();
      assert.equal(seededDevState.users.length, 1);
      assert.equal(seededDevState.users[0].email, 'dev-root@angulwushu.org');

      // Re-opening existing non-empty db.json without ADMIN_EMAIL/ADMIN_PASSWORD succeeds
      const reopenExisting = createStore({
        nodeEnv: 'development',
        seedDemoContent: false,
        adminEmail: '',
        adminPassword: '',
        dataFile: devTmpFile,
      });
      const reopenedState = await reopenExisting.init();
      assert.equal(reopenedState.users.length, 1);
    } finally {
      await closeTestServer(prodServer);
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
      if (mongod) {
        await mongod.stop();
      }
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('TEST A & E: enforces 10 failed logins per email across different IPs without affecting other accounts', async () => {
    const srv = await startTestServer({ trustProxy: 1, loginRateMax: 50, emailLoginMax: 10 });
    try {
      for (let i = 1; i <= 10; i++) {
        const res = await request(srv.baseUrl, '/api/auth/login', {
          method: 'POST',
          headers: { 'X-Forwarded-For': `198.51.100.${i}` },
          body: { email: 'Target.User@example.com', password: 'WrongPassword!1' },
        });
        assert.equal(res.status, 401);
      }

      // 11th attempt from an 11th IP is blocked for the targeted email
      const blockedRes = await request(srv.baseUrl, '/api/auth/login', {
        method: 'POST',
        headers: { 'X-Forwarded-For': '198.51.100.11' },
        body: { email: 'target.user@example.com', password: 'WrongPassword!1' },
      });
      assert.equal(blockedRes.status, 429);

      // TEST E: unrelated account remains unaffected (wrong -> 401, correct -> 200)
      const otherFail = await request(srv.baseUrl, '/api/auth/login', {
        method: 'POST',
        headers: { 'X-Forwarded-For': '198.51.100.11' },
        body: { email: 'admin@angulwushu.org', password: 'WrongPassword!1' },
      });
      assert.equal(otherFail.status, 401);

      const otherOk = await request(srv.baseUrl, '/api/auth/login', {
        method: 'POST',
        headers: { 'X-Forwarded-For': '198.51.100.11' },
        body: { email: 'admin@angulwushu.org', password: 'TestPassword@123' },
      });
      assert.equal(otherOk.status, 200);
    } finally {
      await closeTestServer(srv.server);
    }
  });

  it('TEST B: allows valid login despite shared-IP failures and resets that email failure counter', async () => {
    const sharedSrv = await startTestServer({ loginRateMax: 3, emailLoginMax: 10 });
    try {
      // Fail twice on legitimate account (< 5 DB lock and < 10 email limit), then fill IP quota with other users
      for (let i = 0; i < 2; i++) {
        const mediaFail = await request(sharedSrv.baseUrl, '/api/auth/login', {
          method: 'POST',
          body: { email: 'media@angulwushu.org', password: 'WrongPassword!1' },
        });
        assert.equal(mediaFail.status, 401);
      }

      const otherFail = await request(sharedSrv.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'attacker-guess@example.com', password: 'WrongPassword!1' },
      });
      assert.equal(otherFail.status, 401);

      // Shared IP failure threshold is now reached for wrong guesses
      const ipBlockedGuess = await request(sharedSrv.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'attacker-guess2@example.com', password: 'WrongPassword!1' },
      });
      assert.equal(ipBlockedGuess.status, 429);

      // Legitimate account submits correct password from the same shared IP -> must succeed (200)
      const legitSuccess = await request(sharedSrv.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'media@angulwushu.org', password: 'TestPassword@123' },
      });
      assert.equal(legitSuccess.status, 200);

      // IP limiter must NOT have been reset by the legitimate login
      const stillIpBlockedGuess = await request(sharedSrv.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'attacker-guess3@example.com', password: 'WrongPassword!1' },
      });
      assert.equal(stillIpBlockedGuess.status, 429);
    } finally {
      await closeTestServer(sharedSrv.server);
    }

    // Also confirm successful verification resets the email's rolling failure counter cleanly
    const emailResetSrv = await startTestServer({ loginRateMax: 50, emailLoginMax: 4 });
    try {
      for (let i = 0; i < 3; i++) {
        const preFail = await request(emailResetSrv.baseUrl, '/api/auth/login', {
          method: 'POST',
          body: { email: 'office@angulwushu.org', password: 'WrongPassword!1' },
        });
        assert.equal(preFail.status, 401);
      }

      const resetOk = await request(emailResetSrv.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'office@angulwushu.org', password: 'TestPassword@123' },
      });
      assert.equal(resetOk.status, 200);

      // If counter was reset from 3 -> 0, it should allow a full 4 failures before blocking (not block on 1st failure)
      for (let i = 0; i < 4; i++) {
        const postFail = await request(emailResetSrv.baseUrl, '/api/auth/login', {
          method: 'POST',
          body: { email: 'office@angulwushu.org', password: 'WrongPassword!1' },
        });
        assert.equal(postFail.status, 401);
      }
      const postBlocked = await request(emailResetSrv.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'office@angulwushu.org', password: 'WrongPassword!1' },
      });
      assert.equal(postBlocked.status, 429);
    } finally {
      await closeTestServer(emailResetSrv.server);
    }
  });

  it('TEST C & D: rejects spoofed X-Forwarded-For when TRUST_PROXY is unset and validates TRUST_PROXY parsing', async () => {
    assert.equal(parseTrustProxy(undefined), false);
    assert.equal(parseTrustProxy(''), false);
    assert.equal(parseTrustProxy('false'), false);
    assert.equal(parseTrustProxy('0'), false);
    assert.equal(parseTrustProxy('1'), 1);
    assert.equal(parseTrustProxy('loopback'), 'loopback');
    assert.deepEqual(parseTrustProxy('10.0.0.0/8, 172.16.0.0/12'), ['10.0.0.0/8', '172.16.0.0/12']);
    assert.throws(() => parseTrustProxy('true'), /Invalid TRUST_PROXY/i);
    assert.throws(() => parseTrustProxy('not-a-proxy'), /Invalid TRUST_PROXY/i);
    assert.throws(() => parseTrustProxy('99'), /Invalid TRUST_PROXY/i);

    // TEST C: TRUST_PROXY unset (trustProxy = false) ignores spoofed X-Forwarded-For on form limits
    const untrustedSrv = await startTestServer({ formRateMax: 3 });
    try {
      for (let i = 1; i <= 3; i++) {
        const res = await request(untrustedSrv.baseUrl, '/api/public/newsletter', {
          method: 'POST',
          headers: { 'X-Forwarded-For': `203.0.113.${i}` },
          body: { email: `subscriber${i}@example.com` },
        });
        assert.equal(res.status, 201);
      }

      const blockedSpoof = await request(untrustedSrv.baseUrl, '/api/public/newsletter', {
        method: 'POST',
        headers: { 'X-Forwarded-For': '203.0.113.99' },
        body: { email: 'subscriber4@example.com' },
      });
      assert.equal(blockedSpoof.status, 429);
    } finally {
      await closeTestServer(untrustedSrv.server);
    }

    // TEST D: Explicit TRUST_PROXY=1 uses real right-most proxy client IP and ignores prepended fake hops
    const proxiedSrv = await startTestServer({ trustProxy: 1, formRateMax: 2 });
    try {
      for (const clientIp of ['198.51.100.31', '198.51.100.32', '198.51.100.33']) {
        const okRes = await request(proxiedSrv.baseUrl, '/api/public/newsletter', {
          method: 'POST',
          headers: { 'X-Forwarded-For': clientIp },
          body: { email: `user-${clientIp}@example.com` },
        });
        assert.equal(okRes.status, 201);
      }

      // Spoofing earlier left-hand hops cannot bypass 1-hop trust proxy for 198.51.100.40
      const p1 = await request(proxiedSrv.baseUrl, '/api/public/newsletter', {
        method: 'POST',
        headers: { 'X-Forwarded-For': '9.9.9.1, 198.51.100.40' },
        body: { email: 'sameclient1@example.com' },
      });
      const p2 = await request(proxiedSrv.baseUrl, '/api/public/newsletter', {
        method: 'POST',
        headers: { 'X-Forwarded-For': '9.9.9.2, 198.51.100.40' },
        body: { email: 'sameclient2@example.com' },
      });
      const p3Blocked = await request(proxiedSrv.baseUrl, '/api/public/newsletter', {
        method: 'POST',
        headers: { 'X-Forwarded-For': '9.9.9.3, 198.51.100.40' },
        body: { email: 'sameclient3@example.com' },
      });
      assert.equal(p1.status, 201);
      assert.equal(p2.status, 201);
      assert.equal(p3Blocked.status, 429);
    } finally {
      await closeTestServer(proxiedSrv.server);
    }
  });
});
