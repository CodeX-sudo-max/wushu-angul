import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { ContentItemModel, SiteSectionModel } from '../models/index.js';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function splitItemRecord(item, index = 0) {
  const { id, isVisible, ...rest } = item || {};
  return {
    itemId: String(id),
    data: clone(rest),
    isVisible: isVisible !== false,
    order: Number(rest.order ?? index ?? 0),
  };
}

/**
 * One-time migration utility copying legacy `statesnapshots` payloads
 * into dedicated `SiteSection` and `ContentItem` collections.
 */
export async function migrateSnapshotToModels({
  snapshotDoc,
  snapshotCollection,
  SiteSection = SiteSectionModel,
  ContentItem = ContentItemModel,
  snapshotKey = 'district-angul',
  overwrite = false,
} = {}) {
  const snapshot =
    snapshotDoc !== undefined
      ? snapshotDoc
      : snapshotCollection
        ? await snapshotCollection.findOne({ key: snapshotKey })
        : await mongoose.connection.db.collection('statesnapshots').findOne({ key: snapshotKey });

  if (!snapshot || !snapshot.payload) {
    return {
      foundSnapshot: false,
      sectionsMigrated: 0,
      itemsMigrated: 0,
      skipped: 0,
    };
  }

  const payload = snapshot.payload;
  const sectionsToWrite = [];

  if (payload.settings && typeof payload.settings === 'object') {
    const nextSettings = { ...clone(payload.settings) };
    if (!nextSettings.crestUrl || nextSettings.crestUrl === '/images/association-crest.png') {
      nextSettings.crestUrl = '/images/association-crest.webp';
    }
    sectionsToWrite.push({ key: 'settings', data: nextSettings });
  }

  for (const [key, data] of Object.entries(payload.singletons || {})) {
    if (key && data && typeof data === 'object') {
      sectionsToWrite.push({ key, data: clone(data) });
    }
  }

  let sectionsMigrated = 0;
  let itemsMigrated = 0;
  let skipped = 0;

  for (const sec of sectionsToWrite) {
    const existing = await SiteSection.findOne({ key: sec.key }).lean();
    if (existing && !overwrite) {
      skipped += 1;
      continue;
    }
    await SiteSection.findOneAndUpdate(
      { key: sec.key },
      overwrite
        ? { key: sec.key, data: sec.data }
        : { $setOnInsert: { key: sec.key, data: sec.data } },
      { upsert: true, new: true },
    );
    sectionsMigrated += 1;
  }

  const baseTime = Date.now();
  let globalOffset = 0;
  for (const [section, list] of Object.entries(payload.collections || {})) {
    if (!Array.isArray(list)) continue;
    for (let idx = 0; idx < list.length; idx++) {
      const item = list[idx];
      if (!item || !item.id) {
        skipped += 1;
        continue;
      }
      const existing = await ContentItem.findOne({ itemId: String(item.id) }).lean();
      if (existing && !overwrite) {
        skipped += 1;
        continue;
      }
      const split = splitItemRecord(item, idx);
      const doc = {
        section,
        itemId: split.itemId,
        data: split.data,
        isVisible: split.isVisible,
        order: split.order,
        createdAt: new Date(baseTime - globalOffset * 10),
      };
      globalOffset += 1;
      await ContentItem.findOneAndUpdate(
        { itemId: doc.itemId },
        overwrite ? doc : { $setOnInsert: doc },
        { upsert: true, new: true },
      );
      itemsMigrated += 1;
    }
  }

  return {
    foundSnapshot: true,
    sectionsMigrated,
    itemsMigrated,
    skipped,
  };
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  const overwrite = process.argv.includes('--overwrite');
  if (!env.mongoUri) {
    console.error('MONGODB_URI is required to run snapshot migration.');
    process.exit(1);
  }
  const connected = await connectDB(env.mongoUri);
  if (!connected) {
    console.error('Could not connect to MongoDB.');
    process.exit(1);
  }
  try {
    const result = await migrateSnapshotToModels({ overwrite });
    console.log('Migration complete:', JSON.stringify(result));
  } finally {
    await mongoose.disconnect();
  }
}
