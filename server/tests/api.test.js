import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import {
  findLatestPastEvent,
  findNextUpcomingEvent,
  findSpotlightEvent,
  getEventStatus,
  getEventType,
  getMonthBoundsIso,
  getTodayLocalIso,
  matchesEventFilter,
} from '../../client/src/utils/eventUtils.js';
import { createApp } from '../src/app.js';
import { EVENT_TYPES } from '../src/config/contentSchema.js';
import { validateProductionEnv } from '../src/config/env.js';
import { buildSeedData } from '../src/data/seedData.js';
import { createStore } from '../src/data/store.js';
import { ContentItemModel, SiteSectionModel } from '../src/models/index.js';
import { migrateSnapshotToModels } from '../src/scripts/migrateSnapshotToModels.js';
import { getRecentEmails } from '../src/services/emailService.js';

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

  it('serves health check and clean production bootstrap by default', async () => {
    const health = await request(ctx.baseUrl, '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.json.status, 'ok');

    const boot = await request(ctx.baseUrl, '/api/public/bootstrap');
    assert.equal(boot.status, 200);
    assert.equal(boot.json.settings.siteName, 'ANGUL WUSHU ASSOCIATION');
    assert.equal(boot.json.settings.navbarItems.length, 9);
    assert.equal(boot.json.collections.enquiryOptions.length, 10);
    assert.equal(boot.json.collections.dojos.length, 0);
    assert.equal(boot.json.collections.faqs.length, 0);
    assert.equal(boot.json.collections.galleryAllMedia.length, 0);
  });

  it('keeps production seed free of phone numbers, personal names, claims, and links, and gates demoSeed', async () => {
    assert.throws(
      () => buildSeedData({ nodeEnv: 'production', seedDemoContent: true }),
      /ADMIN_EMAIL and ADMIN_PASSWORD are required in production/i,
    );

    const prodSeed = buildSeedData({
      nodeEnv: 'production',
      seedDemoContent: true,
      adminEmail: 'prod-root@example.com',
      adminPassword: 'ProdStrongPass!99',
    });

    // Only one Platform Admin account is seeded in production, with bcrypt hash
    assert.equal(prodSeed.users.length, 1);
    assert.equal(prodSeed.users[0].roleId, 'role-platform-admin');
    assert.equal(prodSeed.users[0].email, 'prod-root@example.com');
    assert.notEqual(prodSeed.users[0].passwordHash, 'ProdStrongPass!99');
    assert.equal(bcrypt.compareSync('ProdStrongPass!99', prodSeed.users[0].passwordHash), true);

    // Settings, navbar, home navigation buttons, roles, and enquiry options remain intact even in production
    assert.equal(prodSeed.settings.siteName, 'ANGUL WUSHU ASSOCIATION');
    assert.equal(prodSeed.settings.navbarItems.length, 9);
    assert.equal(prodSeed.collections.homeButtons.length, 3);
    assert.ok(prodSeed.roles.length >= 5);
    assert.equal(prodSeed.collections.enquiryOptions.length, 10);

    // All public content collections start empty
    const contentCollections = [
      'historyMilestones',
      'leadershipMembers',
      'testimonials',
      'affiliations',
      'announcements',
      'mediaCoverage',
      'events',
      'galleryAlbums',
      'galleryPhotos',
      'galleryVideos',
      'achievements',
      'dojos',
      'coaches',
      'whyTrainPillars',
      'faqs',
    ];
    for (const key of contentCollections) {
      assert.deepEqual(prodSeed.collections[key], [], `Expected production collection ${key} to be empty`);
    }

    // All text singletons start empty
    const collectStrings = (val) => {
      if (typeof val === 'string') return [val];
      if (Array.isArray(val)) return val.flatMap(collectStrings);
      if (val && typeof val === 'object') return Object.values(val).flatMap(collectStrings);
      return [];
    };

    const singletonStrings = collectStrings(prodSeed.singletons).filter(Boolean);
    assert.deepEqual(singletonStrings, [], 'Expected all production text singletons to be empty');

    // Verify no phone numbers, external/social/map links, or personal names in production seed
    const publicStrings = [
      ...collectStrings(prodSeed.singletons),
      ...collectStrings(prodSeed.collections),
      ...prodSeed.users.map((u) => u.name),
    ];

    const phonePattern = /(?:\+?\d[\d\s\-()]{6,}\d)/;
    const linkPattern = /(?:https?:\/\/|www\.|mailto:|tel:|facebook|instagram|youtube|x\.com|maps\.google)/i;
    const disallowedNamesOrClaims = [
      'Aditya',
      'Rajesh',
      'Patel',
      'Riya',
      'Suman',
      'Nayak',
      'Anil',
      'Kisan',
      'Chintal',
      'Pradhan',
      'Amit',
      'Sahu',
      'Rakesh',
      'Priyanka',
      'Mishra',
      'Deepak',
      'Behera',
      'Subham',
      'Mohanta',
      'Priya',
      'Suresh',
      'Sonakshi',
      'Mohanty',
      'Sadhana',
      'Majhi',
      'Shubham',
      'Shubhashish',
      'Behura',
      'OTV',
      'Samaja',
      'Odisha Bytes',
      'Affiliated',
      'Khelo India',
      'Sports Authority of India',
      'Wushu Association of India',
    ];

    for (const text of publicStrings) {
      assert.equal(phonePattern.test(text), false, `Unexpected phone number in production seed: ${text}`);
      assert.equal(linkPattern.test(text), false, `Unexpected link in production seed: ${text}`);
      for (const forbidden of disallowedNamesOrClaims) {
        assert.equal(
          text.toLowerCase().includes(forbidden.toLowerCase()),
          false,
          `Unexpected name or unverified claim "${forbidden}" in production seed: ${text}`,
        );
      }
    }

    // Opt-in demo seed loads ONLY outside production and keeps obviously fake values
    const demoSeed = buildSeedData({ nodeEnv: 'development', seedDemoContent: true });
    assert.equal(demoSeed.collections.dojos.length, 2);
    assert.equal(demoSeed.collections.faqs.length, 8);
    assert.equal(demoSeed.singletons.contactDetails.phone, '+91 00000 00000');
    assert.equal(demoSeed.singletons.contactDetails.mapsLink, '');
    assert.equal(demoSeed.singletons.footer.youtubeUrl, '');
    assert.ok(demoSeed.collections.coaches.every((c) => c.name === 'Sample Coach'));
    assert.ok(demoSeed.collections.announcements.every((a) => a.title.startsWith('DEMO')));
    assert.ok(demoSeed.collections.events.every((e) => e.title.startsWith('DEMO')));
    assert.ok(demoSeed.collections.events.every((e) => !e.category && EVENT_TYPES.includes(e.type)));
    assert.ok(demoSeed.collections.galleryVideos.every((v) => v.videoUrl === ''));
  });

  it('computes event upcoming/past status from local date, keeps type separate, and picks nearest upcoming featured spotlight', async () => {
    const todayIso = getTodayLocalIso(new Date(2026, 11, 15));
    assert.equal(todayIso, '2026-12-15');
    const bounds = getMonthBoundsIso(new Date(2026, 11, 15));
    assert.equal(bounds.year, 2026);
    assert.equal(bounds.monthIndex, 11);
    assert.equal(bounds.firstIso, '2026-12-01');
    assert.equal(bounds.lastIso, '2026-12-31');

    const sampleEvents = [
      { id: 'past-feat', iso: '2025-02-22', type: 'Tournament', featuredSpotlight: true },
      { id: 'past-sem', iso: '2026-12-14', type: 'Seminars', featuredSpotlight: false },
      { id: 'today-ev', iso: '2026-12-15', type: 'Selection Trials', featuredSpotlight: false },
      { id: 'future-far', iso: '2027-03-20', type: 'Tournament', featuredSpotlight: true },
      { id: 'future-near', iso: '2027-01-10', type: 'Seminars', featuredSpotlight: true },
    ];

    assert.equal(getEventStatus(sampleEvents[0], todayIso), 'past');
    assert.equal(getEventStatus(sampleEvents[1], todayIso), 'past');
    assert.equal(getEventStatus(sampleEvents[2], todayIso), 'upcoming');
    assert.equal(getEventStatus(sampleEvents[3], todayIso), 'upcoming');

    assert.equal(getEventType(sampleEvents[1]), 'Seminars');
    assert.equal(getEventType({ category: 'Upcoming' }), '');
    assert.equal(getEventType({ category: 'Seminars' }), 'Seminars');

    assert.equal(findNextUpcomingEvent(sampleEvents, todayIso)?.id, 'today-ev');
    assert.equal(findLatestPastEvent(sampleEvents, todayIso)?.id, 'past-sem');
    assert.equal(findSpotlightEvent(sampleEvents, todayIso)?.id, 'future-near');
    assert.equal(findSpotlightEvent([sampleEvents[0], sampleEvents[2]], todayIso), null);

    assert.equal(
      sampleEvents.filter((ev) => matchesEventFilter(ev, { category: 'Upcoming' }, todayIso)).length,
      3,
    );
    assert.equal(
      sampleEvents.filter((ev) => matchesEventFilter(ev, { category: 'Past Events' }, todayIso)).length,
      2,
    );
    assert.equal(
      sampleEvents.filter((ev) => matchesEventFilter(ev, { category: 'Seminars' }, todayIso)).length,
      2,
    );

    const coach = await loginAs(ctx.baseUrl, 'coach@angulwushu.org');
    const typedEvt = await request(ctx.baseUrl, '/api/content/events', {
      method: 'POST',
      cookie: coach.cookie,
      body: {
        title: 'Rules Seminar',
        type: 'Seminars',
        iso: '2027-04-05',
        venue: 'Angul Indoor Hall',
        featuredSpotlight: true,
      },
    });
    assert.equal(typedEvt.status, 201);
    assert.equal(typedEvt.json.item.type, 'Seminars');
    assert.equal(typedEvt.json.item.featuredSpotlight, true);

    const badTypeEvt = await request(ctx.baseUrl, '/api/content/events', {
      method: 'POST',
      cookie: coach.cookie,
      body: {
        title: 'Bad Type Event',
        type: 'Upcoming',
        iso: '2027-04-06',
        venue: 'Angul Hall',
      },
    });
    assert.equal(badTypeEvt.status, 400);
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
      body: { title: 'Camp Action', image: '/images/association-crest.webp' },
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

    const badPhoneContact = await request(ctx.baseUrl, '/api/public/enquiries', {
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
    assert.equal(badPhoneContact.status, 400);
    assert.ok(badPhoneContact.json.errors?.phone);

    const validContact = await request(ctx.baseUrl, '/api/public/enquiries', {
      method: 'POST',
      body: {
        sourceType: 'contact',
        fullName: '  Parent Test  ',
        email: '  parent@example.com  ',
        phone: '9861000000',
        queryType: 'join-dojo',
        dojoName: 'Stale Dojo That Must Be Omitted',
        dojoLocation: 'Stale Address',
        subject: '  Beginner batch timings  ',
        message: '  Looking for evening batch for age 9.  ',
      },
    });
    assert.equal(validContact.status, 201);

    const missingFeatureDojo = await request(ctx.baseUrl, '/api/public/enquiries', {
      method: 'POST',
      body: {
        sourceType: 'contact',
        fullName: 'Coach Tester',
        email: 'coach@example.com',
        phone: '9861000001',
        queryType: 'feature-dojo',
        subject: 'Feature my dojo',
        message: 'Please list our training hall.',
      },
    });
    assert.equal(missingFeatureDojo.status, 400);
    assert.ok(missingFeatureDojo.json.errors?.dojoName);
    assert.ok(missingFeatureDojo.json.errors?.dojoLocation);

    const badStudentsFeatureDojo = await request(ctx.baseUrl, '/api/public/enquiries', {
      method: 'POST',
      body: {
        sourceType: 'contact',
        fullName: 'Coach Tester',
        email: 'coach@example.com',
        phone: '9861000001',
        queryType: 'feature-dojo',
        dojoName: 'Angul Dragon Wushu',
        dojoLocation: 'Nalco Nagar, Angul',
        approxStudents: '-5',
        subject: 'Feature my dojo',
        message: 'Please list our training hall.',
      },
    });
    assert.equal(badStudentsFeatureDojo.status, 400);
    assert.ok(badStudentsFeatureDojo.json.errors?.approxStudents);

    const validFeatureDojo = await request(ctx.baseUrl, '/api/public/enquiries', {
      method: 'POST',
      body: {
        sourceType: 'contact',
        fullName: 'Coach Tester',
        email: 'coach@example.com',
        phone: '9861000001',
        queryType: 'feature-dojo',
        dojoName: 'Angul Dragon Wushu',
        dojoLocation: 'Nalco Nagar, Angul',
        headCoach: 'Instructor Sample',
        approxStudents: '45',
        socialLink: 'https://example.com/dojo',
        subject: 'Feature my dojo',
        message: 'Please list our training hall.',
      },
    });
    assert.equal(validFeatureDojo.status, 201);

    const validNewsletter = await request(ctx.baseUrl, '/api/public/newsletter', {
      method: 'POST',
      body: { email: 'subscriber@example.com' },
    });
    assert.equal(validNewsletter.status, 201);

    const helper = await loginAs(ctx.baseUrl, 'office@angulwushu.org');
    const messagesRes = await request(ctx.baseUrl, '/api/admin/messages', { cookie: helper.cookie });
    assert.equal(messagesRes.status, 200);
    const savedContact = messagesRes.json.items.find((m) => m.id === validContact.json.id);
    assert.ok(savedContact);
    assert.equal(savedContact.dojoName, '');
    assert.equal(savedContact.dojoLocation, '');
    const savedFeature = messagesRes.json.items.find((m) => m.id === validFeatureDojo.json.id);
    assert.ok(savedFeature);
    assert.equal(savedFeature.dojoName, 'Angul Dragon Wushu');
    assert.equal(savedFeature.dojoLocation, 'Nalco Nagar, Angul');
    assert.equal(savedFeature.headCoach, 'Instructor Sample');
    assert.equal(savedFeature.approxStudents, '45');
    assert.equal(savedFeature.socialLink, 'https://example.com/dojo');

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

  it('enforces production admin credentials on startup, isolates dev demo accounts, and prevents duplicate admins on restart', async () => {
    // Test A: Production startup without ADMIN_EMAIL / ADMIN_PASSWORD must refuse to start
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

    // Test B & D: Production with valid credentials seeds strictly 1 Platform Admin and stays idempotent on repeated restarts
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

      for (const devEmail of ['admin@angulwushu.org', 'coach@angulwushu.org', 'media@angulwushu.org', 'office@angulwushu.org']) {
        const denied = await request(prodBaseUrl, '/api/auth/login', {
          method: 'POST',
          body: { email: devEmail, password: prodPassword },
        });
        assert.equal(denied.status, 401);
      }

      // Repeated startups (Test D) must not create duplicate Platform Admin records
      const store2 = createStore({
        nodeEnv: 'production',
        adminEmail: prodEmail,
        adminPassword: prodPassword,
        dataFile: tmpDataFile,
      });
      const state2 = await store2.init();
      assert.equal(state2.users.length, 1);

      const store3 = createStore({
        nodeEnv: 'production',
        adminEmail: prodEmail,
        adminPassword: prodPassword,
        dataFile: tmpDataFile,
      });
      const state3 = await store3.init();
      assert.equal(state3.users.length, 1);
    } finally {
      if (prodServer) {
        await new Promise((resolve) => prodServer.close(resolve));
      }
      await fs.rm(tmpDir, { recursive: true, force: true });
    }

    // Test C: Development mode seeds all 5 demo accounts and allows local login for each
    const devCtx = await startTestServer();
    try {
      for (const devEmail of [
        'platform@angulwushu.org',
        'admin@angulwushu.org',
        'media@angulwushu.org',
        'coach@angulwushu.org',
        'office@angulwushu.org',
      ]) {
        const devUser = await loginAs(devCtx.baseUrl, devEmail);
        assert.equal(devUser.user.email, devEmail);
      }
    } finally {
      await new Promise((resolve) => devCtx.server.close(resolve));
    }
  });

  it('supports multi-role combined permissions, escalation guards, Platform Admin protection, read-only messages, safe role deletion, password recovery, and auto-counted About stats', async () => {
    const qaCtx = await startTestServer({ loginRateMax: 50 });
    try {
      const platform = await loginAs(qaCtx.baseUrl, 'platform@angulwushu.org');
      const assoc = await loginAs(qaCtx.baseUrl, 'admin@angulwushu.org');
      const helper = await loginAs(qaCtx.baseUrl, 'office@angulwushu.org');

      // 1. Multi-role assignment grants combined permissions
      const multiUserRes = await request(qaCtx.baseUrl, '/api/admin/users', {
        method: 'POST',
        cookie: assoc.cookie,
        body: {
          name: 'Multi Role Staff',
          email: 'multi@angulwushu.org',
          roleIds: ['role-media-volunteer', 'role-coach'],
          password: 'MultiRole@2026',
        },
      });
      assert.equal(multiUserRes.status, 201);
      assert.deepEqual(multiUserRes.json.user.roleIds.sort(), ['role-coach', 'role-media-volunteer']);

      const multi = await loginAs(qaCtx.baseUrl, 'multi@angulwushu.org', 'MultiRole@2026');
      const createGallery = await request(qaCtx.baseUrl, '/api/content/galleryPhotos', {
        method: 'POST',
        cookie: multi.cookie,
        body: { title: 'Combined Perm Photo', image: '/images/association-crest.webp' },
      });
      assert.equal(createGallery.status, 201);
      const createEvent = await request(qaCtx.baseUrl, '/api/content/events', {
        method: 'POST',
        cookie: multi.cookie,
        body: { title: 'Combined Perm Event', iso: '2027-05-01', venue: 'Angul Stadium' },
      });
      assert.equal(createEvent.status, 201);
      const denyAnnouncements = await request(qaCtx.baseUrl, '/api/content/announcements', {
        method: 'POST',
        cookie: multi.cookie,
        body: { title: 'Not Permitted', date: '2027-05-01' },
      });
      assert.equal(denyAnnouncements.status, 403);

      // 2. Privilege escalation prevention
      const assocGrantLookRole = await request(qaCtx.baseUrl, '/api/admin/roles', {
        method: 'POST',
        cookie: assoc.cookie,
        body: { name: 'Escalated Role', permissions: ['look.edit', 'announcements.view'] },
      });
      assert.equal(assocGrantLookRole.status, 403);

      const assocCreatePlatformUser = await request(qaCtx.baseUrl, '/api/admin/users', {
        method: 'POST',
        cookie: assoc.cookie,
        body: {
          name: 'Spoofed Platform Admin',
          email: 'spoof@angulwushu.org',
          roleIds: ['role-platform-admin'],
          password: 'SpoofPass@2026',
        },
      });
      assert.equal(assocCreatePlatformUser.status, 403);

      // 3. Platform Admin account protection (cannot be modified, disabled, downgraded, or deleted)
      const modPlatformByAssoc = await request(qaCtx.baseUrl, '/api/admin/users/user-platform-admin', {
        method: 'PATCH',
        cookie: assoc.cookie,
        body: { name: 'Hacked', roleIds: ['role-office-helper'] },
      });
      assert.equal(modPlatformByAssoc.status, 403);

      const disablePlatformSelf = await request(qaCtx.baseUrl, '/api/admin/users/user-platform-admin/visibility', {
        method: 'PATCH',
        cookie: platform.cookie,
        body: { isActive: false },
      });
      assert.equal(disablePlatformSelf.status, 403);

      const delPlatformByAssoc = await request(qaCtx.baseUrl, '/api/admin/users/user-platform-admin', {
        method: 'DELETE',
        cookie: assoc.cookie,
      });
      assert.equal(delPlatformByAssoc.status, 403);

      const delPlatformRole = await request(qaCtx.baseUrl, '/api/admin/roles/role-platform-admin', {
        method: 'DELETE',
        cookie: platform.cookie,
      });
      assert.equal(delPlatformRole.status, 403);

      // 4. Visitor messages are strictly read-only (no PATCH /messages/:id mutation)
      const contactPost = await request(qaCtx.baseUrl, '/api/public/enquiries', {
        method: 'POST',
        body: {
          sourceType: 'contact',
          fullName: 'Visitor Name',
          email: 'visitor@example.com',
          phone: '9876543210',
          queryType: 'general',
          subject: 'Training times',
          message: 'When do classes run?',
        },
      });
      assert.equal(contactPost.status, 201);
      const editMsgAttempt = await request(qaCtx.baseUrl, `/api/admin/messages/${contactPost.json.id}`, {
        method: 'PATCH',
        cookie: platform.cookie,
        body: { status: 'resolved', message: 'Edited' },
      });
      assert.equal(editMsgAttempt.status, 404);
      const helperDelDenied = await request(qaCtx.baseUrl, `/api/admin/messages/${contactPost.json.id}`, {
        method: 'DELETE',
        cookie: helper.cookie,
      });
      assert.equal(helperDelDenied.status, 403);

      // 5. Safe role deletion detaches role cleanly from assigned users
      const tempRoleRes = await request(qaCtx.baseUrl, '/api/admin/roles', {
        method: 'POST',
        cookie: assoc.cookie,
        body: { name: 'Temporary FAQ Role', permissions: ['faqs.view', 'faqs.edit'] },
      });
      assert.equal(tempRoleRes.status, 201);

      const tempUserRes = await request(qaCtx.baseUrl, '/api/admin/users', {
        method: 'POST',
        cookie: assoc.cookie,
        body: {
          name: 'Temp Role User',
          email: 'tempuser@angulwushu.org',
          roleIds: [tempRoleRes.json.role.id],
          password: 'TempUser@2026',
        },
      });
      assert.equal(tempUserRes.status, 201);

      const delTempRole = await request(qaCtx.baseUrl, `/api/admin/roles/${tempRoleRes.json.role.id}`, {
        method: 'DELETE',
        cookie: assoc.cookie,
      });
      assert.equal(delTempRole.status, 200);
      assert.equal(delTempRole.json.affectedUsers, 1);

      const tempAuth = await loginAs(qaCtx.baseUrl, 'tempuser@angulwushu.org', 'TempUser@2026');
      assert.deepEqual(tempAuth.user.roleIds, []);
      assert.deepEqual(tempAuth.user.permissions, []);
      const revokedAccess = await request(qaCtx.baseUrl, '/api/content/faqs', { cookie: tempAuth.cookie });
      assert.equal(revokedAccess.status, 403);

      // 6. Auto-computed About stats count visible dojos & coaches dynamically
      await request(qaCtx.baseUrl, '/api/content/dojos', {
        method: 'POST',
        cookie: assoc.cookie,
        body: { name: 'Central Hall Dojo', locality: 'Angul Town', address: 'Main Rd, Angul' },
      });
      await request(qaCtx.baseUrl, '/api/content/coaches', {
        method: 'POST',
        cookie: assoc.cookie,
        body: { name: 'Head Instructor', roleBadge: 'Sanda Coach' },
      });
      const bootWithStats = await request(qaCtx.baseUrl, '/api/public/bootstrap');
      assert.equal(bootWithStats.status, 200);
      const dojoStat = bootWithStats.json.singletons.aboutHero.stats.find((s) => s.label === 'Affiliated Dojos');
      const coachStat = bootWithStats.json.singletons.aboutHero.stats.find((s) => s.label === 'Certified Coaches');
      assert.equal(dojoStat?.value, '1');
      assert.equal(coachStat?.value, '1');

      // 7. Forgot Password -> Reset Password token flow & brute-force lockout after 5 wrong logins
      const forgotRes = await request(qaCtx.baseUrl, '/api/auth/forgot-password', {
        method: 'POST',
        body: { email: 'multi@angulwushu.org' },
      });
      assert.equal(forgotRes.status, 200);
      const emails = getRecentEmails();
      const resetMail = [...emails].reverse().find((e) => e.to === 'multi@angulwushu.org');
      assert.ok(resetMail);
      const tokenMatch = resetMail.text.match(/([a-f0-9]{64})/);
      assert.ok(tokenMatch, 'Expected 64-char hex reset token in recovery email');

      const resetRes = await request(qaCtx.baseUrl, '/api/auth/reset-password', {
        method: 'POST',
        body: {
          token: tokenMatch[1],
          newPassword: 'ResetSuccess@2026',
          confirmPassword: 'ResetSuccess@2026',
        },
      });
      assert.equal(resetRes.status, 200);

      const postResetLogin = await loginAs(qaCtx.baseUrl, 'multi@angulwushu.org', 'ResetSuccess@2026');
      assert.equal(postResetLogin.user.email, 'multi@angulwushu.org');

      // Brute-force 5 wrong password lockout
      for (let i = 0; i < 4; i++) {
        const fail = await request(qaCtx.baseUrl, '/api/auth/login', {
          method: 'POST',
          body: { email: 'multi@angulwushu.org', password: 'WrongPassword!1' },
        });
        assert.equal(fail.status, 401);
      }
      const fifthFail = await request(qaCtx.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'multi@angulwushu.org', password: 'WrongPassword!1' },
      });
      assert.equal(fifthFail.status, 429);

      // 8. Unified server content-schema endpoint + schema-driven type & length validation
      const unauthSchema = await request(qaCtx.baseUrl, '/api/admin/content-schema');
      assert.equal(unauthSchema.status, 401);

      const helperSchema = await request(qaCtx.baseUrl, '/api/admin/content-schema', {
        cookie: helper.cookie,
      });
      assert.equal(helperSchema.status, 200);
      assert.ok(Array.isArray(helperSchema.json.singletons));
      assert.ok(Array.isArray(helperSchema.json.collections));
      assert.ok(Array.isArray(helperSchema.json.uploadPermissions));

      const tooLongFaq = await request(qaCtx.baseUrl, '/api/content/faqs', {
        method: 'POST',
        cookie: assoc.cookie,
        body: { question: 'Q'.repeat(151), answer: 'Valid answer' },
      });
      assert.equal(tooLongFaq.status, 400);

      const badNumberAch = await request(qaCtx.baseUrl, '/api/content/achievements', {
        method: 'POST',
        cookie: assoc.cookie,
        body: { title: 'Test Open', level: 'State', year: 'not-a-year' },
      });
      assert.equal(badNumberAch.status, 400);

      const badBooleanEvent = await request(qaCtx.baseUrl, '/api/content/events', {
        method: 'POST',
        cookie: assoc.cookie,
        body: {
          title: 'Type Test Event',
          iso: '2027-07-01',
          venue: 'Angul',
          featuredSpotlight: 'yes',
        },
      });
      assert.equal(badBooleanEvent.status, 400);

      const badListSingleton = await request(qaCtx.baseUrl, '/api/content/singletons/aboutCommunity', {
        method: 'PUT',
        cookie: assoc.cookie,
        body: { pillars: 'not-an-array' },
      });
      assert.equal(badListSingleton.status, 400);
    } finally {
      await new Promise((resolve) => qaCtx.server.close(resolve));
    }
  });

  it('persists single-document ContentItem and SiteSection writes and migrates legacy snapshots idempotently', async () => {
    // Verify schema definitions cleanly match requirements
    assert.equal(ContentItemModel.schema.path('section').options.index, true);
    assert.equal(ContentItemModel.schema.path('itemId').options.unique, true);
    assert.ok(ContentItemModel.schema.path('createdAt'));
    assert.ok(ContentItemModel.schema.path('updatedAt'));
    assert.equal(SiteSectionModel.schema.path('key').options.unique, true);

    function createMockModel(collectionArr) {
      const ops = [];
      const matches = (doc, filter = {}) =>
        Object.entries(filter).every(([k, v]) => {
          if (v && typeof v === 'object' && '$lt' in v) return doc[k] < v.$lt;
          return doc[k] === v;
        });

      const wrapQuery = (rows) => ({
        sort: (spec = {}) => {
          const sorted = [...rows];
          if (spec.createdAt === -1) {
            sorted.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
          }
          if (spec.timestamp === -1) {
            sorted.sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')));
          }
          return wrapQuery(sorted);
        },
        limit: (n) => wrapQuery(rows.slice(0, n)),
        lean: async () => rows.map((r) => JSON.parse(JSON.stringify(r))),
      });

      return {
        ops,
        find: (filter = {}) => wrapQuery(collectionArr.filter((d) => matches(d, filter))),
        findOne: (filter = {}) => ({
          lean: async () => {
            const found = collectionArr.find((d) => matches(d, filter));
            return found ? JSON.parse(JSON.stringify(found)) : null;
          },
        }),
        create: async (doc) => {
          const copy = JSON.parse(JSON.stringify({ createdAt: new Date(), ...doc }));
          collectionArr.push(copy);
          ops.push({ op: 'create', doc: copy });
          return copy;
        },
        insertMany: async (docs) => {
          const copies = docs.map((d) => JSON.parse(JSON.stringify({ createdAt: new Date(), ...d })));
          collectionArr.push(...copies);
          ops.push({ op: 'insertMany', count: copies.length });
          return copies;
        },
        findOneAndUpdate: async (filter, update) => {
          const idx = collectionArr.findIndex((d) => matches(d, filter));
          const insertData = update.$setOnInsert ? update.$setOnInsert : update;
          if (idx === -1) {
            const created = JSON.parse(JSON.stringify({ ...filter, ...insertData, createdAt: new Date() }));
            collectionArr.push(created);
            ops.push({ op: 'upsertInsert', filter, doc: created });
            return created;
          }
          if (!update.$setOnInsert) {
            collectionArr[idx] = JSON.parse(JSON.stringify({ ...collectionArr[idx], ...update }));
            ops.push({ op: 'updateOne', filter });
          }
          return collectionArr[idx];
        },
        deleteOne: async (filter) => {
          const idx = collectionArr.findIndex((d) => matches(d, filter));
          if (idx !== -1) {
            collectionArr.splice(idx, 1);
            ops.push({ op: 'deleteOne', filter });
          }
          return { deletedCount: idx !== -1 ? 1 : 0 };
        },
        deleteMany: async (filter) => {
          let count = 0;
          for (let i = collectionArr.length - 1; i >= 0; i--) {
            if (matches(collectionArr[i], filter)) {
              collectionArr.splice(i, 1);
              count += 1;
            }
          }
          return { deletedCount: count };
        },
      };
    }

    const dbState = { roles: [], users: [], items: [], sections: [], audits: [] };
    const mockModels = {
      RoleModel: createMockModel(dbState.roles),
      UserModel: createMockModel(dbState.users),
      ContentItemModel: createMockModel(dbState.items),
      SiteSectionModel: createMockModel(dbState.sections),
      AuditLogModel: createMockModel(dbState.audits),
    };

    const dbStore = createStore({
      isDbConnected: () => true,
      models: mockModels,
      defaultPassword: 'TestPassword@123',
    });
    await dbStore.init();

    // Verify single-document writes for create, update, hide, delete, and singleton edits
    mockModels.ContentItemModel.ops.length = 0;
    mockModels.SiteSectionModel.ops.length = 0;

    const createdNotice = await dbStore.createCollectionItem('announcements', {
      title: 'Single Doc Notice',
      date: '2027-08-01',
    });
    assert.equal(mockModels.ContentItemModel.ops.length, 1);
    assert.equal(mockModels.ContentItemModel.ops[0].op, 'create');
    assert.equal(mockModels.ContentItemModel.ops[0].doc.itemId, createdNotice.id);

    await dbStore.updateCollectionItem('announcements', createdNotice.id, { title: 'Updated Notice' });
    assert.equal(mockModels.ContentItemModel.ops.length, 2);
    assert.equal(mockModels.ContentItemModel.ops[1].op, 'updateOne');
    assert.deepEqual(mockModels.ContentItemModel.ops[1].filter, {
      section: 'announcements',
      itemId: createdNotice.id,
    });

    await dbStore.updateCollectionItem(
      'announcements',
      createdNotice.id,
      { isVisible: false },
      { allowVisibilityChange: true },
    );
    assert.equal(mockModels.ContentItemModel.ops.length, 3);
    assert.equal(mockModels.ContentItemModel.ops[2].op, 'updateOne');
    const persistedItem = dbState.items.find((d) => d.itemId === createdNotice.id);
    assert.equal(persistedItem.isVisible, false);
    assert.equal(persistedItem.data.title, 'Updated Notice');

    await dbStore.updateSingleton('homeHero', { tagline: 'Single Section Write' });
    assert.equal(mockModels.SiteSectionModel.ops.length, 1);
    assert.equal(mockModels.SiteSectionModel.ops[0].op, 'updateOne');
    assert.deepEqual(mockModels.SiteSectionModel.ops[0].filter, { key: 'homeHero' });

    // Re-open store from persisted ContentItem + SiteSection collections
    const reloadedStore = createStore({
      isDbConnected: () => true,
      models: mockModels,
      defaultPassword: 'TestPassword@123',
    });
    const reloadedNotice = await reloadedStore.getCollectionItem('announcements', createdNotice.id);
    assert.equal(reloadedNotice.title, 'Updated Notice');
    assert.equal(reloadedNotice.isVisible, false);
    const reloadedHero = await reloadedStore.getSingleton('homeHero');
    assert.equal(reloadedHero.tagline, 'Single Section Write');

    await reloadedStore.deleteCollectionItem('announcements', createdNotice.id);
    assert.equal(dbState.items.some((d) => d.itemId === createdNotice.id), false);

    // One-time migration from legacy StateSnapshot into ContentItem + SiteSection
    const migState = { items: [], sections: [] };
    const migContentModel = createMockModel(migState.items);
    const migSectionModel = createMockModel(migState.sections);

    const legacySnapshot = {
      key: 'district-angul',
      payload: {
        settings: {
          siteName: 'ANGUL WUSHU ASSOCIATION',
          crestUrl: '/images/association-crest.png',
        },
        singletons: {
          homeHero: { headingLine1: 'MIGRATED HERO' },
          footer: { copyrightLine: '2026' },
        },
        collections: {
          announcements: [
            { id: 'ann-1', title: 'Legacy Notice', date: '2026-01-15', isVisible: false },
          ],
          homeButtons: [
            { id: 'btn-1', label: 'News', route: 'news', order: 2, isVisible: true },
          ],
        },
      },
    };

    const firstMig = await migrateSnapshotToModels({
      snapshotDoc: legacySnapshot,
      SiteSection: migSectionModel,
      ContentItem: migContentModel,
    });
    assert.equal(firstMig.foundSnapshot, true);
    assert.equal(firstMig.sectionsMigrated, 3);
    assert.equal(firstMig.itemsMigrated, 2);

    const settingsDoc = migState.sections.find((s) => s.key === 'settings');
    assert.equal(settingsDoc.data.crestUrl, '/images/association-crest.webp');
    const migratedAnn = migState.items.find((i) => i.itemId === 'ann-1');
    assert.equal(migratedAnn.section, 'announcements');
    assert.equal(migratedAnn.isVisible, false);
    assert.equal(migratedAnn.data.title, 'Legacy Notice');
    const migratedBtn = migState.items.find((i) => i.itemId === 'btn-1');
    assert.equal(migratedBtn.order, 2);

    // Running migration a second time skips already migrated records cleanly
    const secondMig = await migrateSnapshotToModels({
      snapshotDoc: legacySnapshot,
      SiteSection: migSectionModel,
      ContentItem: migContentModel,
    });
    assert.equal(secondMig.sectionsMigrated, 0);
    assert.equal(secondMig.itemsMigrated, 0);
    assert.equal(secondMig.skipped, 5);
  });
});
