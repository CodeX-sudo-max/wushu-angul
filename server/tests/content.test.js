import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import { EVENT_TYPES } from '../src/config/contentSchema.js';
import { buildSeedData } from '../src/data/seedData.js';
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
    assert.ok(demoSeed.collections.events.every((e) => !e.category && EVENT_TYPES.includes(e.type)));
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
    const schemaRes = await request(ctx.baseUrl, '/api/admin/content-schema', { cookie: helper.cookie });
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
    const dojoStat = boot.json.singletons.aboutHero.stats.find((s) => s.label === 'Affiliated Dojos');
    const coachStat = boot.json.singletons.aboutHero.stats.find((s) => s.label === 'Certified Coaches');
    assert.equal(dojoStat?.value, '1');
    assert.equal(coachStat?.value, '1');
  });
});
