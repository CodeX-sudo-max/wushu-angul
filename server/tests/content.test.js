import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import { EVENT_TYPES } from '../src/config/contentSchema.js';
import { sortCollectionItems } from '../src/data/repositories/content.js';
import { buildSeedData } from '../src/data/seedData.js';
import { isValidHttpOrLocalUrl } from '../src/middleware/validate.js';
import { closeTestServer, loginAs, request, startTestServer } from './helpers.js';

describe('CMS Content, Seeds & Schema Validation', () => {
  let ctx;

  before(async () => {
    ctx = await startTestServer();
  });

  after(async () => {
    await closeTestServer(ctx.server);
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
  });

  it('keeps production seed free of PII/links and gates demoSeed outside production', () => {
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

    assert.equal(prodSeed.users.length, 1);
    assert.equal(prodSeed.users[0].roleId, 'role-platform-admin');
    assert.equal(bcrypt.compareSync('ProdStrongPass!99', prodSeed.users[0].passwordHash), true);
    assert.deepEqual(prodSeed.collections.dojos, []);
    assert.deepEqual(prodSeed.collections.faqs, []);

    const collectStrings = (val) => {
      if (typeof val === 'string') return [val];
      if (Array.isArray(val)) return val.flatMap(collectStrings);
      if (val && typeof val === 'object') return Object.values(val).flatMap(collectStrings);
      return [];
    };
    const singletonStrings = collectStrings(prodSeed.singletons).filter(Boolean);
    assert.deepEqual(singletonStrings, []);

    const demoSeed = buildSeedData({ nodeEnv: 'development', seedDemoContent: true });
    assert.equal(demoSeed.collections.dojos.length, 2);
    assert.equal(demoSeed.collections.faqs.length, 8);
    assert.equal(demoSeed.singletons.contactDetails.phone, '+91 00000 00000');
    assert.ok(
      demoSeed.collections.events.every((e) => !e.category && EVENT_TYPES.includes(e.type)),
    );
  });

  it('enforces granular content permissions and hide/show exclusion from public bootstrap', async () => {
    const media = await loginAs(ctx.baseUrl, 'media@angulwushu.org');
    const coach = await loginAs(ctx.baseUrl, 'coach@angulwushu.org');
    const helper = await loginAs(ctx.baseUrl, 'office@angulwushu.org');
    const assoc = await loginAs(ctx.baseUrl, 'admin@angulwushu.org');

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

    const denyFooter = await request(ctx.baseUrl, '/api/content/singletons/footer', {
      method: 'PUT',
      cookie: coach.cookie,
      body: { affiliationSubtitle: 'Blocked' },
    });
    assert.equal(denyFooter.status, 403);

    const addNotice = await request(ctx.baseUrl, '/api/content/announcements', {
      method: 'POST',
      cookie: helper.cookie,
      body: { title: 'Trial Circular Notice', date: '2026-12-15' },
    });
    assert.equal(addNotice.status, 201);

    const denyDelete = await request(
      ctx.baseUrl,
      `/api/content/announcements/${addNotice.json.item.id}`,
      { method: 'DELETE', cookie: helper.cookie },
    );
    assert.equal(denyDelete.status, 403);

    const hideNotice = await request(
      ctx.baseUrl,
      `/api/content/announcements/${addNotice.json.item.id}/visibility`,
      { method: 'PATCH', cookie: assoc.cookie, body: { isVisible: false } },
    );
    assert.equal(hideNotice.status, 200);

    const boot = await request(ctx.baseUrl, '/api/public/bootstrap');
    assert.equal(
      boot.json.collections.announcements.some((a) => a.id === addNotice.json.item.id),
      false,
    );
  });

  it('serves content-schema for staff, validates field types/lengths/XSS, and auto-computes About stats', async () => {
    const unauthSchema = await request(ctx.baseUrl, '/api/admin/content-schema');
    assert.equal(unauthSchema.status, 401);

    const helper = await loginAs(ctx.baseUrl, 'office@angulwushu.org');
    const schemaRes = await request(ctx.baseUrl, '/api/admin/content-schema', {
      cookie: helper.cookie,
    });
    assert.equal(schemaRes.status, 200);
    assert.ok(Array.isArray(schemaRes.json.singletons));
    assert.ok(Array.isArray(schemaRes.json.collections));
    assert.ok(Array.isArray(schemaRes.json.uploadPermissions));

    const assoc = await loginAs(ctx.baseUrl, 'admin@angulwushu.org');
    const coach = await loginAs(ctx.baseUrl, 'coach@angulwushu.org');

    const tooLongFaq = await request(ctx.baseUrl, '/api/content/faqs', {
      method: 'POST',
      cookie: assoc.cookie,
      body: { question: 'Q'.repeat(151), answer: 'Valid answer' },
    });
    assert.equal(tooLongFaq.status, 400);

    const badYear = await request(ctx.baseUrl, '/api/content/achievements', {
      method: 'POST',
      cookie: assoc.cookie,
      body: { title: 'Test Open', level: 'State', year: 'not-a-year' },
    });
    assert.equal(badYear.status, 400);

    const badBool = await request(ctx.baseUrl, '/api/content/events', {
      method: 'POST',
      cookie: coach.cookie,
      body: { title: 'Bad Bool', iso: '2027-07-01', venue: 'Angul', featuredSpotlight: 'yes' },
    });
    assert.equal(badBool.status, 400);

    const badList = await request(ctx.baseUrl, '/api/content/singletons/aboutCommunity', {
      method: 'PUT',
      cookie: assoc.cookie,
      body: { pillars: 'not-an-array' },
    });
    assert.equal(badList.status, 400);

    const xssEvent = await request(ctx.baseUrl, '/api/content/events', {
      method: 'POST',
      cookie: coach.cookie,
      body: { title: 'Bad URL', iso: '2027-06-01', venue: 'Hall', image: 'javascript:alert(1)' },
    });
    assert.equal(xssEvent.status, 400);

    await request(ctx.baseUrl, '/api/content/dojos', {
      method: 'POST',
      cookie: assoc.cookie,
      body: { name: 'Central Hall Dojo', locality: 'Angul Town', address: 'Main Rd, Angul' },
    });
    await request(ctx.baseUrl, '/api/content/coaches', {
      method: 'POST',
      cookie: assoc.cookie,
      body: { name: 'Head Instructor', roleBadge: 'Sanda Coach' },
    });
    const boot = await request(ctx.baseUrl, '/api/public/bootstrap');
    const dojoStat = boot.json.singletons.aboutHero.stats.find(
      (s) => s.label === 'Affiliated Dojos',
    );
    const coachStat = boot.json.singletons.aboutHero.stats.find(
      (s) => s.label === 'Certified Coaches',
    );
    assert.equal(dojoStat?.value, '1');
    assert.equal(coachStat?.value, '1');

    // Verify list shape checks and whyTrainPillars.icon validation (B3)
    const okStats = await request(ctx.baseUrl, '/api/content/singletons/aboutHero', {
      method: 'PUT',
      cookie: assoc.cookie,
      body: { stats: [{ label: 'Years Active', value: '15+' }] },
    });
    assert.equal(okStats.status, 200);
    assert.deepEqual(okStats.json.data.stats, [{ label: 'Years Active', value: '15+' }]);

    const badStatsExtraKey = await request(ctx.baseUrl, '/api/content/singletons/aboutHero', {
      method: 'PUT',
      cookie: assoc.cookie,
      body: { stats: [{ label: 'Years', value: '15', extra: 'nope' }] },
    });
    assert.equal(badStatsExtraKey.status, 400);

    const badPillarsObj = await request(ctx.baseUrl, '/api/content/singletons/aboutCommunity', {
      method: 'PUT',
      cookie: assoc.cookie,
      body: { pillars: [{ title: 'Should be string' }] },
    });
    assert.equal(badPillarsObj.status, 400);

    const okPillars = await request(ctx.baseUrl, '/api/content/singletons/aboutCommunity', {
      method: 'PUT',
      cookie: assoc.cookie,
      body: { pillars: ['Grassroots Wushu', 'Certified Coaching'] },
    });
    assert.equal(okPillars.status, 200);
    assert.deepEqual(okPillars.json.data.pillars, ['Grassroots Wushu', 'Certified Coaching']);

    const badMedalists = await request(
      ctx.baseUrl,
      '/api/content/singletons/achievementSpotlight',
      {
        method: 'PUT',
        cookie: assoc.cookie,
        body: { medalists: [{ medal: 'Gold', event: 'Missing Name' }] },
      },
    );
    assert.equal(badMedalists.status, 400);

    const okMedalists = await request(ctx.baseUrl, '/api/content/singletons/achievementSpotlight', {
      method: 'PUT',
      cookie: assoc.cookie,
      body: { medalists: [{ name: 'A. Swain', medal: 'Gold', event: 'Nanquan' }] },
    });
    assert.equal(okMedalists.status, 200);

    const badSubEventsKey = await request(ctx.baseUrl, '/api/content/events', {
      method: 'POST',
      cookie: coach.cookie,
      body: {
        title: 'District Cup',
        iso: '2027-08-15',
        venue: 'Angul Indoor Hall',
        subEvents: [{ title: 'Taolu', category: 'Invalid Key' }],
      },
    });
    assert.equal(badSubEventsKey.status, 400);

    const okEventSubEvents = await request(ctx.baseUrl, '/api/content/events', {
      method: 'POST',
      cookie: coach.cookie,
      body: {
        title: 'District Cup',
        iso: '2027-08-15',
        venue: 'Angul Indoor Hall',
        subEvents: [{ title: 'Junior Taolu', time: '09:00 AM', venue: 'Mat A' }],
      },
    });
    assert.equal(okEventSubEvents.status, 201);
    assert.deepEqual(okEventSubEvents.json.item.subEvents, [
      { title: 'Junior Taolu', time: '09:00 AM', venue: 'Mat A' },
    ]);

    const badAchDetails = await request(ctx.baseUrl, '/api/content/achievements', {
      method: 'POST',
      cookie: assoc.cookie,
      body: {
        title: 'State Open',
        level: 'State',
        year: 2026,
        details: [{ label: 'Venue', value: 'Object instead of string' }],
      },
    });
    assert.equal(badAchDetails.status, 400);

    const okAchDetails = await request(ctx.baseUrl, '/api/content/achievements', {
      method: 'POST',
      cookie: assoc.cookie,
      body: {
        title: 'State Open',
        level: 'State',
        year: 2026,
        details: ['Venue: Cuttack Indoor Stadium', '5 Gold, 3 Silver'],
      },
    });
    assert.equal(okAchDetails.status, 201);

    const badPillarIcon = await request(ctx.baseUrl, '/api/content/whyTrainPillars', {
      method: 'POST',
      cookie: assoc.cookie,
      body: {
        title: 'Certified Coaching',
        description: 'Qualified instructors',
        icon: 'nope_icon',
      },
    });
    assert.equal(badPillarIcon.status, 400);

    const okPillarIcon = await request(ctx.baseUrl, '/api/content/whyTrainPillars', {
      method: 'POST',
      cookie: assoc.cookie,
      body: {
        title: 'Certified Coaching',
        description: 'Qualified instructors',
        icon: 'event_note',
      },
    });
    assert.equal(okPillarIcon.status, 201);
  });

  it('rejects non-string object fields with 400 and oversized 20 MB content payloads with 413', async () => {
    const assoc = await loginAs(ctx.baseUrl, 'admin@angulwushu.org');

    const objectTitleRes = await request(ctx.baseUrl, '/api/content/events', {
      method: 'POST',
      cookie: assoc.cookie,
      body: {
        title: { unexpected: 'object' },
        iso: '2027-08-01',
        venue: 'Angul',
      },
    });
    assert.equal(objectTitleRes.status, 400);
    assert.match(objectTitleRes.json.error, /must be text/i);

    const objectSingletonRes = await request(ctx.baseUrl, '/api/content/singletons/homeHero', {
      method: 'PUT',
      cookie: assoc.cookie,
      body: {
        headingLine1: ['not', 'a', 'string'],
      },
    });
    assert.equal(objectSingletonRes.status, 400);
    assert.match(objectSingletonRes.json.error, /must be text/i);

    const twentyMbRes = await request(ctx.baseUrl, '/api/content/events', {
      method: 'POST',
      cookie: assoc.cookie,
      body: {
        title: 'Large Payload Test',
        iso: '2027-08-01',
        venue: 'Angul',
        description: 'A'.repeat(20 * 1024 * 1024),
      },
    });
    assert.ok(twentyMbRes.status === 400 || twentyMbRes.status === 413);
    assert.equal(twentyMbRes.status, 413);
  });

  it('validates albumId references against galleryAlbums and homeButtons.route against VALID_PUBLIC_ROUTES', async () => {
    const assoc = await loginAs(ctx.baseUrl, 'admin@angulwushu.org');
    const media = await loginAs(ctx.baseUrl, 'media@angulwushu.org');

    const createdAlbum = await request(ctx.baseUrl, '/api/content/galleryAlbums', {
      method: 'POST',
      cookie: media.cookie,
      body: { title: 'District Meet 2026 Album' },
    });
    assert.equal(createdAlbum.status, 201);
    const albumId = createdAlbum.json.item.id;

    const validPhoto = await request(ctx.baseUrl, '/api/content/galleryPhotos', {
      method: 'POST',
      cookie: media.cookie,
      body: {
        title: 'Opening Ceremony',
        image: '/images/association-crest.webp',
        albumId,
      },
    });
    assert.equal(validPhoto.status, 201);
    assert.equal(validPhoto.json.item.albumId, albumId);

    const invalidPhotoAlbum = await request(ctx.baseUrl, '/api/content/galleryPhotos', {
      method: 'POST',
      cookie: media.cookie,
      body: {
        title: 'Orphan Photo',
        image: '/images/association-crest.webp',
        albumId: 'gall-nonexistent-id',
      },
    });
    assert.equal(invalidPhotoAlbum.status, 400);

    const invalidVideoAlbum = await request(ctx.baseUrl, '/api/content/galleryVideos', {
      method: 'POST',
      cookie: media.cookie,
      body: {
        title: 'Orphan Video',
        videoUrl: 'https://example.com/video',
        albumId: 'gall-nonexistent-id',
      },
    });
    assert.equal(invalidVideoAlbum.status, 400);

    const invalidPhotoUpdate = await request(
      ctx.baseUrl,
      `/api/content/galleryPhotos/${validPhoto.json.item.id}`,
      {
        method: 'PUT',
        cookie: media.cookie,
        body: { albumId: 'gall-nonexistent-id' },
      },
    );
    assert.equal(invalidPhotoUpdate.status, 400);

    const validButton = await request(ctx.baseUrl, '/api/content/homeButtons', {
      method: 'POST',
      cookie: assoc.cookie,
      body: { label: 'Explore Dojos', route: 'dojos' },
    });
    assert.equal(validButton.status, 201);
    assert.equal(validButton.json.item.route, 'dojos');

    const invalidButtonRoute = await request(ctx.baseUrl, '/api/content/homeButtons', {
      method: 'POST',
      cookie: assoc.cookie,
      body: { label: 'Broken Route', route: 'not-a-valid-page' },
    });
    assert.equal(invalidButtonRoute.status, 400);

    const slashButtonRoute = await request(
      ctx.baseUrl,
      `/api/content/homeButtons/${validButton.json.item.id}`,
      {
        method: 'PUT',
        cookie: assoc.cookie,
        body: { route: '/invalid-slash' },
      },
    );
    assert.equal(slashButtonRoute.status, 400);
  });

  it('sorts announcements, media coverage, events, and achievements newest-first in both public bootstrap and admin lists', async () => {
    const assoc = await loginAs(ctx.baseUrl, 'admin@angulwushu.org');

    // 1. Announcements: add newer first, then older afterward
    const annNew = await request(ctx.baseUrl, '/api/content/announcements', {
      method: 'POST',
      cookie: assoc.cookie,
      body: { title: 'Order Test Today Notice', date: '2027-01-01' },
    });
    const annOld = await request(ctx.baseUrl, '/api/content/announcements', {
      method: 'POST',
      cookie: assoc.cookie,
      body: { title: 'Order Test Last Month Notice', date: '2026-12-01' },
    });
    assert.equal(annNew.status, 201);
    assert.equal(annOld.status, 201);

    // 2. Media coverage: add newer first, then older and undated afterward
    const medNew = await request(ctx.baseUrl, '/api/content/mediaCoverage', {
      method: 'POST',
      cookie: assoc.cookie,
      body: { title: 'Order Media Newer', outlet: 'OTV', date: '2026-12-20' },
    });
    const medOld = await request(ctx.baseUrl, '/api/content/mediaCoverage', {
      method: 'POST',
      cookie: assoc.cookie,
      body: { title: 'Order Media Older', outlet: 'OTV', date: '2026-10-15' },
    });
    const medUndated = await request(ctx.baseUrl, '/api/content/mediaCoverage', {
      method: 'POST',
      cookie: assoc.cookie,
      body: { title: 'Order Media No Date', outlet: 'OTV', date: '' },
    });
    assert.equal(medNew.status, 201);
    assert.equal(medOld.status, 201);
    assert.equal(medUndated.status, 201);

    // 3. Events: add newer first, then older afterward
    const evNew = await request(ctx.baseUrl, '/api/content/events', {
      method: 'POST',
      cookie: assoc.cookie,
      body: { title: 'Order Event Newer', iso: '2027-09-20', venue: 'Angul' },
    });
    const evOld = await request(ctx.baseUrl, '/api/content/events', {
      method: 'POST',
      cookie: assoc.cookie,
      body: { title: 'Order Event Older', iso: '2027-03-10', venue: 'Angul' },
    });
    assert.equal(evNew.status, 201);
    assert.equal(evOld.status, 201);

    // 4. Achievements: add different years with older year created last
    const ach2026 = await request(ctx.baseUrl, '/api/content/achievements', {
      method: 'POST',
      cookie: assoc.cookie,
      body: { title: 'Order Ach 2026', level: 'State', year: 2026 },
    });
    const ach2021 = await request(ctx.baseUrl, '/api/content/achievements', {
      method: 'POST',
      cookie: assoc.cookie,
      body: { title: 'Order Ach 2021', level: 'State', year: 2021 },
    });
    const ach2024 = await request(ctx.baseUrl, '/api/content/achievements', {
      method: 'POST',
      cookie: assoc.cookie,
      body: { title: 'Order Ach 2024', level: 'State', year: 2024 },
    });
    assert.equal(ach2026.status, 201);
    assert.equal(ach2021.status, 201);
    assert.equal(ach2024.status, 201);

    const boot = await request(ctx.baseUrl, '/api/public/bootstrap');
    const adminAnn = await request(ctx.baseUrl, '/api/content/announcements', {
      cookie: assoc.cookie,
    });
    const adminMed = await request(ctx.baseUrl, '/api/content/mediaCoverage', {
      cookie: assoc.cookie,
    });
    const adminEv = await request(ctx.baseUrl, '/api/content/events', { cookie: assoc.cookie });
    const adminAch = await request(ctx.baseUrl, '/api/content/achievements', {
      cookie: assoc.cookie,
    });

    const expectBefore = (list, firstId, secondId) => {
      const i1 = list.findIndex((x) => x.id === firstId);
      const i2 = list.findIndex((x) => x.id === secondId);
      assert.ok(i1 !== -1 && i2 !== -1 && i1 < i2);
    };

    for (const list of [boot.json.collections.announcements, adminAnn.json.items]) {
      expectBefore(list, annNew.json.item.id, annOld.json.item.id);
    }
    assert.deepEqual(
      adminAnn.json.items.filter((x) => x.isVisible !== false).map((x) => x.id),
      boot.json.collections.announcements.map((x) => x.id),
    );

    for (const list of [boot.json.collections.mediaCoverage, adminMed.json.items]) {
      expectBefore(list, medNew.json.item.id, medOld.json.item.id);
      expectBefore(list, medOld.json.item.id, medUndated.json.item.id);
    }
    assert.deepEqual(
      adminMed.json.items.filter((x) => x.isVisible !== false).map((x) => x.id),
      boot.json.collections.mediaCoverage.map((x) => x.id),
    );

    for (const list of [boot.json.collections.events, adminEv.json.items]) {
      expectBefore(list, evNew.json.item.id, evOld.json.item.id);
    }
    assert.deepEqual(
      adminEv.json.items.filter((x) => x.isVisible !== false).map((x) => x.id),
      boot.json.collections.events.map((x) => x.id),
    );

    for (const list of [boot.json.collections.achievements, adminAch.json.items]) {
      expectBefore(list, ach2026.json.item.id, ach2024.json.item.id);
      expectBefore(list, ach2024.json.item.id, ach2021.json.item.id);
    }
    assert.deepEqual(
      adminAch.json.items.filter((x) => x.isVisible !== false).map((x) => x.id),
      boot.json.collections.achievements.map((x) => x.id),
    );

    // 5. Unit check for missing/invalid dates & non-mutation
    const rawAnnouncements = [
      { id: 'bad-feb', date: '2026-02-30' },
      { id: 'older', date: '2025-05-10' },
      { id: 'tbd', date: 'TBD' },
      { id: 'newest', date: '2026-12-25' },
      { id: 'missing', date: '' },
    ];
    const snapshotBefore = rawAnnouncements.map((r) => r.id);
    const sortedAnnouncements = sortCollectionItems('announcements', rawAnnouncements);
    assert.deepEqual(
      rawAnnouncements.map((r) => r.id),
      snapshotBefore,
    );
    assert.deepEqual(
      sortedAnnouncements.slice(0, 2).map((r) => r.id),
      ['newest', 'older'],
    );
    assert.deepEqual(
      sortedAnnouncements.slice(2).map((r) => r.id),
      ['bad-feb', 'tbd', 'missing'],
    );
  });

  it('rejects protocol-relative and backslash URL bypasses across isValidHttpOrLocalUrl and all link endpoints', async () => {
    assert.equal(isValidHttpOrLocalUrl('//evil.example.com'), false);
    assert.equal(isValidHttpOrLocalUrl('//evil.example.com/page'), false);
    assert.equal(isValidHttpOrLocalUrl('  //evil.example.com/page  '), false);
    assert.equal(isValidHttpOrLocalUrl('/\\evil.example.com'), false);
    assert.equal(isValidHttpOrLocalUrl('javascript:alert(1)'), false);
    assert.equal(isValidHttpOrLocalUrl('/uploads/photo.jpg'), true);
    assert.equal(isValidHttpOrLocalUrl('/about'), true);
    assert.equal(isValidHttpOrLocalUrl('https://facebook.com'), true);
    assert.equal(isValidHttpOrLocalUrl('http://example.com'), true);
    assert.equal(isValidHttpOrLocalUrl(''), true);

    const platform = await loginAs(ctx.baseUrl, 'platform@angulwushu.org');
    const malicious = ['//evil.example.com', '//evil.example.com/page', '/\\evil.example.com'];

    // Footer social links
    for (const field of ['facebookUrl', 'xUrl', 'instagramUrl', 'youtubeUrl']) {
      for (const badUrl of malicious) {
        const res = await request(ctx.baseUrl, '/api/content/singletons/footer', {
          method: 'PUT',
          cookie: platform.cookie,
          body: { [field]: badUrl },
        });
        assert.equal(res.status, 400);
      }
    }
    const okFooter = await request(ctx.baseUrl, '/api/content/singletons/footer', {
      method: 'PUT',
      cookie: platform.cookie,
      body: { facebookUrl: 'https://facebook.com', xUrl: 'http://example.com' },
    });
    assert.equal(okFooter.status, 200);

    // Contact maps links
    for (const field of ['mapsLink', 'mapEmbedUrl']) {
      const badContact = await request(ctx.baseUrl, '/api/content/singletons/contactDetails', {
        method: 'PUT',
        cookie: platform.cookie,
        body: { [field]: '//evil.example.com/page' },
      });
      assert.equal(badContact.status, 400);
    }

    // Collection link and upload fields
    const badChecks = [
      ['/api/content/affiliations', { name: 'Org', website: '//evil.example.com/page' }],
      ['/api/content/affiliations', { name: 'Org', logo: '/\\evil.example.com' }],
      [
        '/api/content/announcements',
        { title: 'Notice', date: '2027-06-01', circularUrl: '//evil.example.com' },
      ],
      [
        '/api/content/mediaCoverage',
        { title: 'Story', outlet: 'OTV', externalUrl: '//evil.example.com/page' },
      ],
      ['/api/content/galleryVideos', { title: 'Vid', videoUrl: '/\\evil.example.com' }],
      [
        '/api/content/dojos',
        { name: 'Dojo', locality: 'Angul', address: 'Main Rd', mapsLink: '//evil.example.com' },
      ],
    ];
    for (const [endpoint, body] of badChecks) {
      const res = await request(ctx.baseUrl, endpoint, {
        method: 'POST',
        cookie: platform.cookie,
        body,
      });
      assert.equal(res.status, 400);
    }

    // Valid local upload and external http(s) links still succeed
    const okAnnouncement = await request(ctx.baseUrl, '/api/content/announcements', {
      method: 'POST',
      cookie: platform.cookie,
      body: { title: 'Circular OK', date: '2027-06-01', circularUrl: '/uploads/photo.jpg' },
    });
    assert.equal(okAnnouncement.status, 201);

    const okVideo = await request(ctx.baseUrl, '/api/content/galleryVideos', {
      method: 'POST',
      cookie: platform.cookie,
      body: { title: 'Video OK', videoUrl: 'http://example.com' },
    });
    assert.equal(okVideo.status, 201);

    // Site settings look links (crestUrl & faviconUrl)
    for (const field of ['crestUrl', 'faviconUrl']) {
      const badLook = await request(ctx.baseUrl, '/api/admin/settings/look', {
        method: 'PUT',
        cookie: platform.cookie,
        body: { [field]: '//evil.example.com/page' },
      });
      assert.equal(badLook.status, 400);
    }
    const okLook = await request(ctx.baseUrl, '/api/admin/settings/look', {
      method: 'PUT',
      cookie: platform.cookie,
      body: { crestUrl: '/uploads/photo.jpg' },
    });
    assert.equal(okLook.status, 200);
  });
});
