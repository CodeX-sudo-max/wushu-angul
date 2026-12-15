import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { createStore } from '../src/data/store.js';

async function startTestServer(options = {}) {
  const store = createStore({ memoryOnly: true, defaultPassword: 'TestPassword@123' });
  await store.init();
  const { app } = createApp({
    store,
    rateWindowMs: 60_000,
    loginRateMax: options.loginRateMax || 50,
    formRateMax: options.formRateMax || 50,
    uploadRateMax: 50,
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  return { server, baseUrl, store };
}

async function request(baseUrl, path, { method = 'GET', body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const setCookie = res.headers.get('set-cookie');
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status, json, setCookie, headers: res.headers };
}

async function loginAs(baseUrl, email, password = 'TestPassword@123') {
  const res = await request(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  assert.equal(res.status, 200);
  assert.ok(res.setCookie, 'Login must set HttpOnly session cookie');
  assert.match(res.setCookie, /HttpOnly/i);
  assert.match(res.setCookie, /SameSite=Lax/i);
  assert.equal(res.json.user.passwordHash, undefined);
  return { cookie: res.setCookie.split(';')[0], user: res.json.user };
}

describe('Angul Wushu Association API & RBAC', () => {
  let ctx;

  before(async () => {
    ctx = await startTestServer();
  });

  after(async () => {
    await new Promise((resolve) => ctx.server.close(resolve));
  });

  it('serves health check and public bootstrap with Stitch prototype content', async () => {
    const health = await request(ctx.baseUrl, '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.json.status, 'ok');

    const boot = await request(ctx.baseUrl, '/api/public/bootstrap');
    assert.equal(boot.status, 200);
    assert.equal(boot.json.settings.siteName, 'ANGUL WUSHU ASSOCIATION');
    assert.equal(boot.json.collections.dojos.length, 2);
    assert.equal(boot.json.collections.faqs.length, 8);
    assert.equal(boot.json.collections.medalsByLevel.length, 3);
    assert.ok(boot.json.collections.galleryAllMedia.length >= 12);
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

  it('enforces permission-key access control across all roles (allow & deny)', async () => {
    const media = await loginAs(ctx.baseUrl, 'media@angulwushu.org');
    const coach = await loginAs(ctx.baseUrl, 'coach@angulwushu.org');
    const helper = await loginAs(ctx.baseUrl, 'office@angulwushu.org');
    const assoc = await loginAs(ctx.baseUrl, 'admin@angulwushu.org');
    const platform = await loginAs(ctx.baseUrl, 'platform@angulwushu.org');

    // Media Volunteer: allowed gallery.create, blocked from members.edit & dojos.delete
    const addPhoto = await request(ctx.baseUrl, '/api/content/galleryPhotos', {
      method: 'POST',
      cookie: media.cookie,
      body: { title: 'Camp Action', image: '/images/association-crest.png' },
    });
    assert.equal(addPhoto.status, 201);
    const denyMemberEdit = await request(ctx.baseUrl, '/api/content/leadershipMembers/mem-1', {
      method: 'PUT',
      cookie: media.cookie,
      body: { name: 'Blocked Edit' },
    });
    assert.equal(denyMemberEdit.status, 403);

    // Coach: allowed events.create, blocked from footer.edit & affiliations.delete
    const addEvent = await request(ctx.baseUrl, '/api/content/events', {
      method: 'POST',
      cookie: coach.cookie,
      body: { title: 'District Selection Camp', iso: '2026-05-10', venue: 'Angul Hall' },
    });
    assert.equal(addEvent.status, 201);
    const denyFooter = await request(ctx.baseUrl, '/api/content/singletons/footer', {
      method: 'PUT',
      cookie: coach.cookie,
      body: { affiliationSubtitle: 'Blocked' },
    });
    assert.equal(denyFooter.status, 403);

    // Office Helper: allowed announcements.create, blocked from announcements.delete
    const addNotice = await request(ctx.baseUrl, '/api/content/announcements', {
      method: 'POST',
      cookie: helper.cookie,
      body: { title: 'Trial Circular Notice', date: '2026-12-15' },
    });
    assert.equal(addNotice.status, 201);
    const denyDeleteNotice = await request(
      ctx.baseUrl,
      `/api/content/announcements/${addNotice.json.item.id}`,
      { method: 'DELETE', cookie: helper.cookie },
    );
    assert.equal(denyDeleteNotice.status, 403);

    // Association Admin: allowed users.manage & announcements.hide, blocked from look.edit & navbar.edit
    const hideNotice = await request(
      ctx.baseUrl,
      `/api/content/announcements/${addNotice.json.item.id}/visibility`,
      { method: 'PATCH', cookie: assoc.cookie, body: { isVisible: false } },
    );
    assert.equal(hideNotice.status, 200);
    assert.equal(hideNotice.json.item.isVisible, false);

    // Hidden item must disappear from public bootstrap
    const bootAfterHide = await request(ctx.baseUrl, '/api/public/bootstrap');
    assert.equal(
      bootAfterHide.json.collections.announcements.some((a) => a.id === addNotice.json.item.id),
      false,
    );

    const denyLook = await request(ctx.baseUrl, '/api/admin/settings/look', {
      method: 'PUT',
      cookie: assoc.cookie,
      body: { brandOrange: '#000000' },
    });
    assert.equal(denyLook.status, 403);

    // Platform Admin: allowed look.edit & roles.manage
    const allowLook = await request(ctx.baseUrl, '/api/admin/settings/look', {
      method: 'PUT',
      cookie: platform.cookie,
      body: { brandOrange: '#F96822' },
    });
    assert.equal(allowLook.status, 200);

    // Create a custom role and verify immediate permission enforcement
    const newRole = await request(ctx.baseUrl, '/api/admin/roles', {
      method: 'POST',
      cookie: platform.cookie,
      body: { name: 'FAQ Reviewer', permissions: ['faqs.view', 'faqs.edit'] },
    });
    assert.equal(newRole.status, 201);

    const newUser = await request(ctx.baseUrl, '/api/admin/users', {
      method: 'POST',
      cookie: platform.cookie,
      body: {
        name: 'Custom Staff',
        email: 'faqstaff@angulwushu.org',
        roleId: newRole.json.role.id,
        password: 'CustomUser@123',
      },
    });
    assert.equal(newUser.status, 201);

    const customAuth = await loginAs(ctx.baseUrl, 'faqstaff@angulwushu.org', 'CustomUser@123');
    const faqList = await request(ctx.baseUrl, '/api/content/faqs', { cookie: customAuth.cookie });
    assert.equal(faqList.status, 200);
    const faqCreateDenied = await request(ctx.baseUrl, '/api/content/faqs', {
      method: 'POST',
      cookie: customAuth.cookie,
      body: { question: 'Blocked?', answer: 'No create perm' },
    });
    assert.equal(faqCreateDenied.status, 403);
  });

  it('validates public forms, stores messages, and enforces upload restrictions', async () => {
    const invalidContact = await request(ctx.baseUrl, '/api/public/enquiries', {
      method: 'POST',
      body: { sourceType: 'contact', fullName: 'A', email: 'bad-email' },
    });
    assert.equal(invalidContact.status, 400);

    const validContact = await request(ctx.baseUrl, '/api/public/enquiries', {
      method: 'POST',
      body: {
        sourceType: 'contact',
        fullName: 'Parent Test',
        email: 'parent@example.com',
        phone: '+91 98610 00000',
        queryType: 'join-dojo',
        subject: 'Beginner batch timings',
        message: 'Looking for evening batch for age 9.',
      },
    });
    assert.equal(validContact.status, 201);

    const validNewsletter = await request(ctx.baseUrl, '/api/public/newsletter', {
      method: 'POST',
      body: { email: 'subscriber@example.com' },
    });
    assert.equal(validNewsletter.status, 201);

    const helper = await loginAs(ctx.baseUrl, 'office@angulwushu.org');
    const messagesRes = await request(ctx.baseUrl, '/api/admin/messages', { cookie: helper.cookie });
    assert.equal(messagesRes.status, 200);
    assert.ok(messagesRes.json.items.some((m) => m.id === validContact.json.id));

    // Office Helper cannot delete messages
    const delDenied = await request(ctx.baseUrl, `/api/admin/messages/${validContact.json.id}`, {
      method: 'DELETE',
      cookie: helper.cookie,
    });
    assert.equal(delDenied.status, 403);

    // Upload validation rejects executable MIME type
    const media = await loginAs(ctx.baseUrl, 'media@angulwushu.org');
    const badUpload = await request(ctx.baseUrl, '/api/admin/upload', {
      method: 'POST',
      cookie: media.cookie,
      body: {
        fileName: 'malware.exe',
        mimeType: 'application/x-msdownload',
        dataBase64: Buffer.from('MZ').toString('base64'),
      },
    });
    assert.equal(badUpload.status, 400);

    // Audit log is append-only (no delete route)
    const platform = await loginAs(ctx.baseUrl, 'platform@angulwushu.org');
    const auditDel = await request(ctx.baseUrl, '/api/admin/audit-logs/aud-1', {
      method: 'DELETE',
      cookie: platform.cookie,
    });
    assert.equal(auditDel.status, 404);
  });

  it('invalidates existing sessions on password change and enforces rate limits', async () => {
    const limited = await startTestServer({ loginRateMax: 2 });
    try {
      const { cookie: oldCookie } = await loginAs(limited.baseUrl, 'coach@angulwushu.org');
      const changeRes = await request(limited.baseUrl, '/api/auth/change-password', {
        method: 'POST',
        cookie: oldCookie,
        body: { currentPassword: 'TestPassword@123', newPassword: 'NewPassword@456' },
      });
      assert.equal(changeRes.status, 200);

      // Old cookie must no longer authenticate
      const meOld = await request(limited.baseUrl, '/api/auth/me', { cookie: oldCookie });
      assert.equal(meOld.json.user, null);

      // New cookie works
      const newCookie = changeRes.setCookie.split(';')[0];
      const meNew = await request(limited.baseUrl, '/api/auth/me', { cookie: newCookie });
      assert.equal(meNew.json.user.email, 'coach@angulwushu.org');

      // 2nd login allowed (loginRateMax = 2)
      const secondLogin = await request(limited.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'coach@angulwushu.org', password: 'NewPassword@456' },
      });
      assert.equal(secondLogin.status, 200);

      // 3rd login hits rate limit (loginRateMax = 2)
      const hitLimit = await request(limited.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'coach@angulwushu.org', password: 'NewPassword@456' },
      });
      assert.equal(hitLimit.status, 429);
    } finally {
      await new Promise((resolve) => limited.server.close(resolve));
    }
  });

  it('blocks XSS URLs, disguised uploads, isVisible bypass, and validates settings/users/logout', async () => {
    const coach = await loginAs(ctx.baseUrl, 'coach@angulwushu.org');
    const platform = await loginAs(ctx.baseUrl, 'platform@angulwushu.org');

    // Coach CAN upload a valid PNG (magic bytes)
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const coachUpload = await request(ctx.baseUrl, '/api/admin/upload', {
      method: 'POST',
      cookie: coach.cookie,
      body: {
        fileName: 'event.png',
        mimeType: 'image/png',
        dataBase64: validPng.toString('base64'),
      },
    });
    assert.equal(coachUpload.status, 201);

    // Disguised HTML claiming image/png must be rejected by magic-byte check
    const disguised = await request(ctx.baseUrl, '/api/admin/upload', {
      method: 'POST',
      cookie: coach.cookie,
      body: {
        fileName: 'fake.png',
        mimeType: 'image/png',
        dataBase64: Buffer.from('<script>alert(1)</script>').toString('base64'),
      },
    });
    assert.equal(disguised.status, 400);

    // Stored javascript: URL XSS rejected on content endpoints
    const xssEvent = await request(ctx.baseUrl, '/api/content/events', {
      method: 'POST',
      cookie: coach.cookie,
      body: {
        title: 'Bad URL Event',
        iso: '2026-06-01',
        venue: 'Hall',
        image: 'javascript:alert(1)',
      },
    });
    assert.equal(xssEvent.status, 400);

    // PUT cannot change isVisible without .hide permission
    const createdEvt = await request(ctx.baseUrl, '/api/content/events', {
      method: 'POST',
      cookie: coach.cookie,
      body: { title: 'Valid Event', iso: '2026-06-02', venue: 'Angul Hall' },
    });
    assert.equal(createdEvt.status, 201);
    await request(ctx.baseUrl, `/api/content/events/${createdEvt.json.item.id}`, {
      method: 'PUT',
      cookie: coach.cookie,
      body: { isVisible: false },
    });
    const evtList = await request(ctx.baseUrl, '/api/content/events', { cookie: coach.cookie });
    const storedEvt = evtList.json.items.find((e) => e.id === createdEvt.json.item.id);
    assert.equal(storedEvt.isVisible, true);

    // Public forms return field-level errors on 400
    const badFaq = await request(ctx.baseUrl, '/api/public/enquiries', {
      method: 'POST',
      body: { sourceType: 'faq', fullName: '' },
    });
    assert.equal(badFaq.status, 400);
    assert.ok(badFaq.json.errors.fullName);

    // Settings validation (invalid hex & out-of-bounds maxUploadMb)
    const badColor = await request(ctx.baseUrl, '/api/admin/settings/look', {
      method: 'PUT',
      cookie: platform.cookie,
      body: { brandOrange: 'not-a-hex' },
    });
    assert.equal(badColor.status, 400);

    const badSystem = await request(ctx.baseUrl, '/api/admin/settings/system', {
      method: 'PUT',
      cookie: platform.cookie,
      body: { maxUploadMb: 999 },
    });
    assert.equal(badSystem.status, 400);

    // Logout clears session immediately
    const logoutRes = await request(ctx.baseUrl, '/api/auth/logout', {
      method: 'POST',
      cookie: coach.cookie,
    });
    assert.equal(logoutRes.status, 200);
    const meAfterLogout = await request(ctx.baseUrl, '/api/auth/me', { cookie: coach.cookie });
    assert.equal(meAfterLogout.json.user, null);

    // Deactivating a user invalidates their session
    const helper = await loginAs(ctx.baseUrl, 'office@angulwushu.org');
    await request(ctx.baseUrl, '/api/admin/users/user-office-helper', {
      method: 'PATCH',
      cookie: platform.cookie,
      body: { isActive: false },
    });
    const meDeactivated = await request(ctx.baseUrl, '/api/auth/me', { cookie: helper.cookie });
    assert.equal(meDeactivated.json.user, null);
  });
});
