import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { closeTestServer, loginAs, request, startTestServer } from './helpers.js';

describe('Media Upload Security', () => {
  let ctx;

  before(async () => {
    ctx = await startTestServer();
  });

  after(async () => {
    await closeTestServer(ctx.server);
  });

  it('accepts valid PNG uploads with matching magic bytes', async () => {
    const coach = await loginAs(ctx.baseUrl, 'coach@angulwushu.org');
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

    const res = await request(ctx.baseUrl, '/api/admin/upload', {
      method: 'POST',
      cookie: coach.cookie,
      body: {
        fileName: 'event.png',
        mimeType: 'image/png',
        dataBase64: validPng.toString('base64'),
      },
    });
    assert.equal(res.status, 201);
    assert.ok(res.json.file.url);
  });

  it('rejects unsupported MIME types and disguised files failing magic-byte verification', async () => {
    const media = await loginAs(ctx.baseUrl, 'media@angulwushu.org');

    const badMime = await request(ctx.baseUrl, '/api/admin/upload', {
      method: 'POST',
      cookie: media.cookie,
      body: {
        fileName: 'malware.exe',
        mimeType: 'application/x-msdownload',
        dataBase64: Buffer.from('MZ').toString('base64'),
      },
    });
    assert.equal(badMime.status, 400);

    const disguised = await request(ctx.baseUrl, '/api/admin/upload', {
      method: 'POST',
      cookie: media.cookie,
      body: {
        fileName: 'fake.png',
        mimeType: 'image/png',
        dataBase64: Buffer.from('<script>alert(1)</script>').toString('base64'),
      },
    });
    assert.equal(disguised.status, 400);
  });

  it('allows image uploads larger than 100 KB on /api/admin/upload within the 35 MB upload limit', async () => {
    const coach = await loginAs(ctx.baseUrl, 'coach@angulwushu.org');
    const largeValidPng = Buffer.alloc(150 * 1024, 0);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(largeValidPng, 0);

    const res = await request(ctx.baseUrl, '/api/admin/upload', {
      method: 'POST',
      cookie: coach.cookie,
      body: {
        fileName: 'large-event.png',
        mimeType: 'image/png',
        dataBase64: largeValidPng.toString('base64'),
      },
    });
    assert.equal(res.status, 201);
    assert.ok(res.json.file.url);
  });
});
