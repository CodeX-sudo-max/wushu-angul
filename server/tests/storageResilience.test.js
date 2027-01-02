import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { createStore } from '../src/data/store.js';
import { ContentItemModel } from '../src/models/index.js';
import { closeTestServer, loginAs, request } from './helpers.js';

describe('Storage Backend Selection, Disconnect Safety & Save Error Handling', () => {
  let mongod;
  let server;
  let tmpDir;

  afterEach(async () => {
    await closeTestServer(server);
    server = null;
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    if (mongod) {
      await mongod.stop();
      mongod = null;
    }
    if (tmpDir) {
      await fs.rm(tmpDir, { recursive: true, force: true });
      tmpDir = null;
    }
  });

  it('refuses production startup when MONGODB_URI is missing or invalid', async () => {
    const serverDir = path.resolve(import.meta.dirname, '..');

    const badUriBoot = spawnSync(process.execPath, ['src/index.js'], {
      cwd: serverDir,
      env: {
        ...process.env,
        NODE_ENV: 'production',
        AUTH_SECRET: 'test-prod-auth-secret-long-enough',
        ADMIN_EMAIL: 'prod@angulwushu.org',
        ADMIN_PASSWORD: 'ProdPassword!2026',
        MONGODB_URI: 'mongodb://127.0.0.1:1/wushu_unreachable?serverSelectionTimeoutMS=500',
      },
      encoding: 'utf8',
    });
    assert.notEqual(badUriBoot.status, 0);
    assert.match(badUriBoot.stderr, /MongoDB is unavailable/i);
    assert.match(badUriBoot.stderr, /production startup has been aborted/i);

    await assert.rejects(
      () => connectDB('', { isProduction: true }),
      /JSON fallback is disabled in production/i,
    );
  });

  it('keeps JSON file storage working in development and memory/file storage in test when MongoDB is unavailable', async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'wushu-dev-fallback-'));
    const devFile = path.join(tmpDir, 'dev-db.json');

    const connected = await connectDB('mongodb://127.0.0.1:1/wushu_unreachable', {
      isProduction: false,
    });
    assert.equal(connected, false);

    const devStore = createStore({
      nodeEnv: 'development',
      seedDemoContent: false,
      adminEmail: 'devadmin@angulwushu.org',
      adminPassword: 'DevPassword!2026',
      dataFile: devFile,
      isDbConnected: () => false,
    });
    await devStore.init();
    assert.equal(devStore.getStorageBackend(), 'file');

    const created = await devStore.createCollectionItem('announcements', {
      title: 'Dev Fallback Notice',
      date: '2027-02-01',
    });
    assert.equal(created.title, 'Dev Fallback Notice');

    const rawSaved = JSON.parse(await fs.readFile(devFile, 'utf8'));
    assert.ok(rawSaved.collections.announcements.some((a) => a.id === created.id));

    const testMemStore = createStore({
      nodeEnv: 'test',
      memoryOnly: true,
      includeTestUsers: true,
      isDbConnected: () => false,
    });
    await testMemStore.init();
    assert.equal(testMemStore.getStorageBackend(), 'memory');
    const memCreated = await testMemStore.createCollectionItem('faqs', {
      question: 'Test Question?',
      answer: 'Test Answer.',
    });
    assert.equal(memCreated.question, 'Test Question?');
  });

  it('locks MongoDB at startup, returns HTTP 500 on disconnect/save failure, and never writes JSON fallback', async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'wushu-prod-mongo-'));
    const forbiddenFallbackFile = path.join(tmpDir, 'should-not-exist.json');

    mongod = await MongoMemoryServer.create();
    const ok = await connectDB(mongod.getUri(), { isProduction: true });
    assert.equal(ok, true);

    const store = createStore({
      nodeEnv: 'production',
      adminEmail: 'prod@angulwushu.org',
      adminPassword: 'ProdPassword!2026',
      dataFile: forbiddenFallbackFile,
    });
    await store.init();
    assert.equal(store.getStorageBackend(), 'mongodb');

    const { app } = createApp({ store, rateWindowMs: 60_000, loginRateMax: 50, formRateMax: 50 });
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    const admin = await loginAs(baseUrl, 'prod@angulwushu.org', 'ProdPassword!2026');

    // Healthy MongoDB write succeeds and persists to MongoDB without creating JSON fallback file
    const okSave = await request(baseUrl, '/api/content/announcements', {
      method: 'POST',
      cookie: admin.cookie,
      body: { title: 'Mongo Connected Notice', date: '2027-04-01' },
    });
    assert.equal(okSave.status, 201);
    const dbDoc = await ContentItemModel.findOne({ itemId: okSave.json.item.id }).lean();
    assert.ok(dbDoc);

    // Simulate MongoDB disconnect after startup
    await mongoose.disconnect();
    await mongod.stop();
    mongod = null;

    const failedCreate = await request(baseUrl, '/api/content/announcements', {
      method: 'POST',
      cookie: admin.cookie,
      body: { title: 'Should Fail Save', date: '2027-04-02' },
    });
    assert.equal(failedCreate.status, 500);
    assert.equal(failedCreate.json.error, "Couldn't save, please try again.");

    const failedSingleton = await request(baseUrl, '/api/content/singletons/homeHero', {
      method: 'PUT',
      cookie: admin.cookie,
      body: { tagline: 'Should Not Persist' },
    });
    assert.equal(failedSingleton.status, 500);
    assert.equal(failedSingleton.json.error, "Couldn't save, please try again.");

    const failedPublic = await request(baseUrl, '/api/public/newsletter', {
      method: 'POST',
      body: { email: 'visitor@example.com' },
    });
    assert.equal(failedPublic.status, 500);
    assert.equal(failedPublic.json.error, "Couldn't save, please try again.");

    // Backend must remain locked on mongodb, never switch to JSON, and never leak unsaved ghost records into cache
    assert.equal(store.getStorageBackend(), 'mongodb');
    await assert.rejects(() => fs.access(forbiddenFallbackFile));

    const boot = await request(baseUrl, '/api/public/bootstrap');
    assert.equal(
      boot.json.collections.announcements.some((a) => a.title === 'Should Fail Save'),
      false,
    );
    assert.notEqual(boot.json.singletons.homeHero.tagline, 'Should Not Persist');
  });

  it('propagates unexpected database write exceptions as HTTP 500 without mutating JSON or memory cache', async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'wushu-write-error-'));
    const forbiddenFallbackFile = path.join(tmpDir, 'never-written.json');

    mongod = await MongoMemoryServer.create();
    await connectDB(mongod.getUri(), { isProduction: true });

    const failingContentModel = {
      find: () => ({ sort: () => ({ lean: async () => [] }) }),
      insertMany: async () => [],
      create: async () => {
        throw new Error('Simulated primary write failure');
      },
      findOneAndUpdate: async () => {
        throw new Error('Simulated update failure');
      },
      deleteOne: async () => {
        throw new Error('Simulated delete failure');
      },
    };

    const store = createStore({
      nodeEnv: 'production',
      adminEmail: 'prod2@angulwushu.org',
      adminPassword: 'ProdPassword!2026',
      dataFile: forbiddenFallbackFile,
      models: { ContentItemModel: failingContentModel },
    });
    await store.init();

    const { app } = createApp({ store, rateWindowMs: 60_000, loginRateMax: 50 });
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    const admin = await loginAs(baseUrl, 'prod2@angulwushu.org', 'ProdPassword!2026');
    const res = await request(baseUrl, '/api/content/announcements', {
      method: 'POST',
      cookie: admin.cookie,
      body: { title: 'Unsaved Ghost Check', date: '2027-05-01' },
    });
    assert.equal(res.status, 500);
    assert.equal(res.json.error, "Couldn't save, please try again.");
    await assert.rejects(() => fs.access(forbiddenFallbackFile));

    const boot = await request(baseUrl, '/api/public/bootstrap');
    assert.equal(boot.json.collections.announcements.length, 0);
  });
});
