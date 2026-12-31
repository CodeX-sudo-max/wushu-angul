import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { validateProductionEnv } from '../src/config/env.js';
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

  it('invalidates existing sessions on password change and enforces login rate limits', async () => {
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

      const secondLogin = await request(limited.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'coach@angulwushu.org', password: 'NewPassword@456' },
      });
      assert.equal(secondLogin.status, 200);

      const hitLimit = await request(limited.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'coach@angulwushu.org', password: 'NewPassword@456' },
      });
      assert.equal(hitLimit.status, 429);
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
      () => validateProductionEnv({ isProduction: true, authSecret: 'secret-value', adminEmail: '', adminPassword: '' }),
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
    try {
      const prodEmail = 'prod-admin@example.com';
      const prodPassword = 'ProdSecret#2026!';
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
    } finally {
      await closeTestServer(prodServer);
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
