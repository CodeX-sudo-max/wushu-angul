import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { closeTestServer, loginAs, request, startTestServer } from './helpers.js';

describe('Public Forms, Visitor Messages & Audit Log', () => {
  let ctx;

  before(async () => {
    ctx = await startTestServer();
  });

  after(async () => {
    await closeTestServer(ctx.server);
  });

  it('validates contact and FAQ forms with field-level errors and conditional dojo fields', async () => {
    const badFaq = await request(ctx.baseUrl, '/api/public/enquiries', {
      method: 'POST',
      body: { sourceType: 'faq', fullName: '' },
    });
    assert.equal(badFaq.status, 400);
    assert.ok(badFaq.json.errors.fullName);

    const badPhone = await request(ctx.baseUrl, '/api/public/enquiries', {
      method: 'POST',
      body: {
        sourceType: 'contact',
        fullName: 'Parent Test',
        email: 'parent@example.com',
        phone: '+91 98610 00000',
        queryType: 'join-dojo',
        subject: 'Batch',
        message: 'Evening timings',
      },
    });
    assert.equal(badPhone.status, 400);
    assert.ok(badPhone.json.errors?.phone);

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

    const validContact = await request(ctx.baseUrl, '/api/public/enquiries', {
      method: 'POST',
      body: {
        sourceType: 'contact',
        fullName: 'Parent Test',
        email: 'parent@example.com',
        phone: '9861000000',
        queryType: 'join-dojo',
        dojoName: 'Stale Dojo Name',
        dojoLocation: 'Stale Address',
        subject: 'Beginner batch timings',
        message: 'Looking for evening batch.',
      },
    });
    assert.equal(validContact.status, 201);

    const validFeature = await request(ctx.baseUrl, '/api/public/enquiries', {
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
    assert.equal(validFeature.status, 201);

    const helper = await loginAs(ctx.baseUrl, 'office@angulwushu.org');
    const messagesRes = await request(ctx.baseUrl, '/api/admin/messages', { cookie: helper.cookie });
    assert.equal(messagesRes.status, 200);

    const savedContact = messagesRes.json.items.find((m) => m.id === validContact.json.id);
    assert.equal(savedContact.dojoName, '');
    const savedFeature = messagesRes.json.items.find((m) => m.id === validFeature.json.id);
    assert.equal(savedFeature.dojoName, 'Angul Dragon Wushu');
  });

  it('keeps visitor messages strictly read-only and audit logs append-only', async () => {
    const post = await request(ctx.baseUrl, '/api/public/enquiries', {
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
    assert.equal(post.status, 201);

    const platform = await loginAs(ctx.baseUrl, 'platform@angulwushu.org');
    const helper = await loginAs(ctx.baseUrl, 'office@angulwushu.org');

    const patchDenied = await request(ctx.baseUrl, `/api/admin/messages/${post.json.id}`, {
      method: 'PATCH',
      cookie: platform.cookie,
      body: { status: 'resolved', message: 'Edited' },
    });
    assert.equal(patchDenied.status, 404);

    const delDenied = await request(ctx.baseUrl, `/api/admin/messages/${post.json.id}`, {
      method: 'DELETE',
      cookie: helper.cookie,
    });
    assert.equal(delDenied.status, 403);

    const newsletterRes = await request(ctx.baseUrl, '/api/public/newsletter', {
      method: 'POST',
      body: { email: 'subscriber@example.com' },
    });
    assert.equal(newsletterRes.status, 201);

    const auditDel = await request(ctx.baseUrl, '/api/admin/audit-logs/aud-1', {
      method: 'DELETE',
      cookie: platform.cookie,
    });
    assert.equal(auditDel.status, 404);
  });
});
