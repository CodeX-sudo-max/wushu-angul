import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import { createStore } from '../src/data/store.js';
import { ContentItemModel, SiteSectionModel } from '../src/models/index.js';
import { migrateSnapshotToModels } from '../src/scripts/migrateSnapshotToModels.js';

describe('MongoDB Store Integration (mongodb-memory-server)', () => {
  let mongod;
  let store;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    const connected = await connectDB(mongod.getUri());
    assert.equal(connected, true, 'Expected connectDB to connect to in-memory MongoDB');
    store = createStore({
      nodeEnv: 'development',
      adminEmail: 'mongoadmin@angulwushu.org',
      adminPassword: 'MongoAdmin!2026',
    });
    await store.init();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  });

  it('creates and updates users in MongoDB', async () => {
    const passwordHash = await bcrypt.hash('UserPass@2026', 10);
    const created = await store.createUser({
      name: 'Mongo Coach',
      email: 'mongocoach@angulwushu.org',
      roleIds: ['role-coach'],
      passwordHash,
    });
    assert.ok(created.id);
    assert.equal(created.email, 'mongocoach@angulwushu.org');
    assert.deepEqual(created.roleIds, ['role-coach']);

    const updated = await store.updateUser(created.id, {
      name: 'Mongo Lead Coach',
      roleIds: ['role-coach', 'role-media-volunteer'],
    });
    assert.equal(updated.after.name, 'Mongo Lead Coach');
    assert.deepEqual(updated.after.roleIds.sort(), ['role-coach', 'role-media-volunteer']);

    const fetched = await store.findUserById(created.id);
    assert.equal(fetched.name, 'Mongo Lead Coach');
  });

  it('creates and updates roles in MongoDB', async () => {
    const createdRole = await store.createRole({
      name: 'Mongo Editor',
      description: 'Manages news items',
      permissions: ['announcements.view', 'announcements.create'],
    });
    assert.ok(createdRole.id);
    assert.equal(createdRole.name, 'Mongo Editor');

    const updatedRole = await store.updateRole(createdRole.id, {
      permissions: ['announcements.view', 'announcements.create', 'announcements.edit'],
    });
    assert.equal(updatedRole.after.permissions.length, 3);

    const allRoles = await store.listRoles();
    const persisted = allRoles.find((r) => r.id === createdRole.id);
    assert.ok(persisted);
    assert.ok(persisted.permissions.includes('announcements.edit'));
  });

  it('persists content create, update, hide, and delete as single documents in ContentItem and SiteSection', async () => {
    const created = await store.createCollectionItem('announcements', {
      title: 'Mongo Notice',
      date: '2027-09-01',
    });
    const dbDoc = await ContentItemModel.findOne({ itemId: created.id }).lean();
    assert.ok(dbDoc);
    assert.equal(dbDoc.section, 'announcements');
    assert.equal(dbDoc.isVisible, true);
    assert.equal(dbDoc.data.title, 'Mongo Notice');

    await store.updateCollectionItem('announcements', created.id, {
      title: 'Mongo Notice Updated',
    });
    const updatedDoc = await ContentItemModel.findOne({ itemId: created.id }).lean();
    assert.equal(updatedDoc.data.title, 'Mongo Notice Updated');

    await store.updateCollectionItem(
      'announcements',
      created.id,
      { isVisible: false },
      { allowVisibilityChange: true },
    );
    const hiddenDoc = await ContentItemModel.findOne({ itemId: created.id }).lean();
    assert.equal(hiddenDoc.isVisible, false);

    await store.updateSingleton('homeHero', { tagline: 'Mongo Stored Tagline' });
    const heroDoc = await SiteSectionModel.findOne({ key: 'homeHero' }).lean();
    assert.equal(heroDoc.data.tagline, 'Mongo Stored Tagline');

    await store.deleteCollectionItem('announcements', created.id);
    const removedDoc = await ContentItemModel.findOne({ itemId: created.id }).lean();
    assert.equal(removedDoc, null);
  });

  it('appends audit logs and queries by actor and action filters in MongoDB', async () => {
    await store.appendAuditLog({
      id: 'aud-mongo-1',
      actorId: 'u-1',
      actorEmail: 'coach@angulwushu.org',
      actorRole: 'Coach',
      action: 'events.create',
      resourceType: 'events',
      resourceId: 'evt-1',
      summary: 'Created event',
      status: 'success',
      timestamp: '2026-12-30T10:00:00.000Z',
    });
    await store.appendAuditLog({
      id: 'aud-mongo-2',
      actorId: 'u-2',
      actorEmail: 'admin@angulwushu.org',
      actorRole: 'Association Admin',
      action: 'roles.edit',
      resourceType: 'role',
      resourceId: 'role-1',
      summary: 'Edited role',
      status: 'success',
      timestamp: '2026-12-30T11:00:00.000Z',
    });

    const byActor = await store.queryAuditLogs({ actor: 'coach@angulwushu.org' });
    assert.equal(byActor.length, 1);
    assert.equal(byActor[0].id, 'aud-mongo-1');

    const byAction = await store.queryAuditLogs({ action: 'roles.edit' });
    assert.equal(byAction.length, 1);
    assert.equal(byAction[0].id, 'aud-mongo-2');
  });

  it('migrates a legacy statesnapshots document in MongoDB idempotently', async () => {
    const legacyColl = mongoose.connection.db.collection('statesnapshots');
    await legacyColl.insertOne({
      key: 'legacy-test-snapshot',
      payload: {
        settings: { siteName: 'MIGRATED DISTRICT', crestUrl: '/images/association-crest.png' },
        singletons: { customSection: { headingLine1: 'MIGRATED SECTION' } },
        collections: {
          announcements: [
            { id: 'mig-ann-1', title: 'Migrated Item', date: '2026-02-01', isVisible: false },
          ],
        },
      },
    });

    const firstRun = await migrateSnapshotToModels({ snapshotKey: 'legacy-test-snapshot' });
    assert.equal(firstRun.foundSnapshot, true);
    assert.equal(firstRun.itemsMigrated, 1);

    const migDoc = await ContentItemModel.findOne({ itemId: 'mig-ann-1' }).lean();
    assert.ok(migDoc);
    assert.equal(migDoc.isVisible, false);

    const secondRun = await migrateSnapshotToModels({ snapshotKey: 'legacy-test-snapshot' });
    assert.equal(secondRun.sectionsMigrated, 0);
    assert.equal(secondRun.itemsMigrated, 0);
  });
});
