import fs from 'node:fs/promises';
import path from 'node:path';
import { isDbConnected } from '../config/db.js';
import { env } from '../config/env.js';
import {
  AuditLogModel,
  ContentItemModel,
  RoleModel,
  SiteSectionModel,
  UserModel,
} from '../models/index.js';
import { createAuditRepository } from './repositories/audit.js';
import {
  createContentRepository,
  fromContentItemDoc,
  migrateLegacyImageSettings,
  toContentItemDoc,
} from './repositories/content.js';
import { createRolesRepository, migrateLegacyRoles } from './repositories/roles.js';
import { createSessionsRepository } from './repositories/sessions.js';
import { createUsersRepository, normalizeUserRecord } from './repositories/users.js';
import { buildSeedData } from './seedData.js';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function createStore(options = {}) {
  const memoryOnly = Boolean(options.memoryOnly);
  const dataFile = options.dataFile || env.dataFile;
  const checkDb = options.isDbConnected || isDbConnected;
  const models = {
    RoleModel,
    UserModel,
    ContentItemModel,
    SiteSectionModel,
    AuditLogModel,
    ...options.models,
  };

  let state = null;
  let initPromise = null;
  let storageBackend = null; // Locked once during init(): 'mongodb' | 'file' | 'memory'

  function createDbSaveError(reason, cause) {
    const err = new Error(reason || 'Database write failed while using MongoDB backend.');
    err.status = 500;
    err.publicMessage = "Couldn't save, please try again.";
    if (cause) err.cause = cause;
    return err;
  }

  async function persistFile() {
    if (storageBackend !== 'file' || memoryOnly) return;
    await fs.mkdir(path.dirname(dataFile), { recursive: true });
    await fs.writeFile(dataFile, JSON.stringify(state, null, 2), 'utf8');
  }

  async function persistChange(commitState, dbWriteFn, rollbackState) {
    if (storageBackend === 'mongodb') {
      if (!checkDb()) {
        throw createDbSaveError('MongoDB connection lost. Refusing silent JSON fallback.');
      }
      try {
        await dbWriteFn();
      } catch (cause) {
        throw createDbSaveError(cause?.message || 'MongoDB write failed.', cause);
      }
      commitState();
      return;
    }

    commitState();
    if (storageBackend === 'file') {
      try {
        await persistFile();
      } catch (cause) {
        if (typeof rollbackState === 'function') rollbackState();
        throw cause;
      }
    }
  }

  async function init() {
    if (state) return state;
    if (initPromise) return initPromise;

    initPromise = (async () => {
      const nodeEnv = options.nodeEnv !== undefined ? options.nodeEnv : env.nodeEnv;
      const isProd = nodeEnv === 'production';
      const allowLocalFallback = nodeEnv === 'development' || nodeEnv === 'test';
      const seed = buildSeedData({ ...options, allowEmptyUsersOnExistingDb: true });
      const missingAdminMessage = isProd
        ? 'ADMIN_EMAIL and ADMIN_PASSWORD are required in production and must not be empty.'
        : 'ADMIN_EMAIL and ADMIN_PASSWORD are required when the users collection is empty and SEED_DEMO_CONTENT is not enabled.';

      if (checkDb()) {
        storageBackend = 'mongodb';
        const [dbRoles, initialDbUsers, dbSections, dbItems, dbAudits] = await Promise.all([
          models.RoleModel.find({}).lean(),
          models.UserModel.find({}).lean(),
          models.SiteSectionModel.find({}).lean(),
          models.ContentItemModel.find({}).sort({ createdAt: -1 }).lean(),
          models.AuditLogModel.find({}).sort({ timestamp: -1 }).limit(500).lean(),
        ]);

        if (dbRoles.length === 0) {
          await models.RoleModel.insertMany(seed.roles);
        }

        let dbUsers = initialDbUsers;
        if (dbUsers.length === 0 && seed.users.length === 0) {
          throw new Error(missingAdminMessage);
        }
        if (isProd && seed.users.length > 0) {
          const [prodAdmin] = seed.users;
          const hasProdAdmin = dbUsers.some(
            (u) =>
              u.id === prodAdmin.id ||
              String(u.email || '').toLowerCase() === prodAdmin.email.toLowerCase(),
          );
          if (!hasProdAdmin) {
            await models.UserModel.findOneAndUpdate(
              { email: prodAdmin.email },
              { $setOnInsert: prodAdmin },
              { upsert: true },
            );
            dbUsers = await models.UserModel.find({}).lean();
          }
        } else if (dbUsers.length === 0) {
          await models.UserModel.insertMany(seed.users);
          dbUsers = await models.UserModel.find({}).lean();
        }

        const sectionMap = new Map(dbSections.map((s) => [s.key, s.data]));
        if (!sectionMap.has('settings')) {
          await models.SiteSectionModel.findOneAndUpdate(
            { key: 'settings' },
            { $setOnInsert: { key: 'settings', data: clone(seed.settings) } },
            { upsert: true, new: true },
          );
        }

        const singletons = {};
        for (const [key, defaultData] of Object.entries(seed.singletons)) {
          if (sectionMap.has(key)) {
            singletons[key] = clone(sectionMap.get(key));
          } else {
            singletons[key] = clone(defaultData);
            await models.SiteSectionModel.findOneAndUpdate(
              { key },
              { $setOnInsert: { key, data: clone(defaultData) } },
              { upsert: true, new: true },
            );
          }
        }

        const collections = Object.fromEntries(
          Object.keys(seed.collections).map((name) => [name, []]),
        );

        if (dbItems.length === 0) {
          const baseTime = Date.now();
          let offset = 0;
          const seedDocs = [];
          for (const [section, list] of Object.entries(seed.collections)) {
            for (const item of list) {
              seedDocs.push(toContentItemDoc(section, item, new Date(baseTime - offset * 10)));
              offset += 1;
              collections[section].push(clone(item));
            }
          }
          if (seedDocs.length > 0) {
            await models.ContentItemModel.insertMany(seedDocs);
          }
        } else {
          for (const doc of dbItems) {
            if (!collections[doc.section]) collections[doc.section] = [];
            collections[doc.section].push(fromContentItemDoc(doc));
          }
        }

        state = {
          settings: migrateLegacyImageSettings(
            sectionMap.get('settings') ? clone(sectionMap.get('settings')) : seed.settings,
            seed.settings,
          ),
          singletons,
          collections,
          roles: migrateLegacyRoles(
            dbRoles.length > 0 ? dbRoles.map(({ _id, __v, ...r }) => r) : seed.roles,
          ),
          users: (dbUsers.length > 0 ? dbUsers.map(({ _id, __v, ...u }) => u) : seed.users).map(
            normalizeUserRecord,
          ),
          sessions: {},
          auditLogs: (dbAudits || []).map(({ _id, __v, ...a }) => a),
        };
        return state;
      }

      if (isProd || !allowLocalFallback) {
        throw new Error(
          'MongoDB is unavailable and JSON file storage is restricted to development and test environments. Production startup has been aborted.',
        );
      }

      storageBackend = memoryOnly ? 'memory' : 'file';

      if (!memoryOnly) {
        try {
          const raw = await fs.readFile(dataFile, 'utf8');
          const parsed = JSON.parse(raw);
          let users =
            Array.isArray(parsed.users) && parsed.users.length ? parsed.users : seed.users;
          let shouldPersist = !Array.isArray(parsed.users) || parsed.users.length === 0;

          if (users.length === 0) {
            throw new Error(missingAdminMessage);
          }

          if (isProd && seed.users.length > 0) {
            const [prodAdmin] = seed.users;
            const hasProdAdmin = users.some(
              (u) =>
                u.id === prodAdmin.id ||
                String(u.email || '').toLowerCase() === prodAdmin.email.toLowerCase(),
            );
            if (!hasProdAdmin) {
              users = [...users, prodAdmin];
              shouldPersist = true;
            }
          }

          state = {
            ...seed,
            ...parsed,
            settings: migrateLegacyImageSettings(
              { ...seed.settings, ...parsed.settings },
              seed.settings,
            ),
            singletons: { ...seed.singletons, ...parsed.singletons },
            collections: { ...seed.collections, ...parsed.collections },
            roles: migrateLegacyRoles(
              Array.isArray(parsed.roles) && parsed.roles.length ? parsed.roles : seed.roles,
            ),
            users: users.map(normalizeUserRecord),
            sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
            auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
          };
          if (shouldPersist) {
            await persistFile();
          }
          return state;
        } catch {
          // Initialize fresh local repository file from seed
        }
      }

      if (seed.users.length === 0) {
        throw new Error(missingAdminMessage);
      }

      state = seed;
      await persistFile();
      return state;
    })();

    try {
      return await initPromise;
    } finally {
      initPromise = null;
    }
  }

  const ctx = {
    getState: init,
    isMongoBackend: () => storageBackend === 'mongodb',
    isLiveDbConnected: checkDb,
    createDbError: createDbSaveError,
    persistChange,
    models,
    persistFile,
  };

  return {
    init,
    getStorageBackend: () => storageBackend,
    ...createContentRepository(ctx),
    ...createUsersRepository(ctx),
    ...createRolesRepository(ctx),
    ...createSessionsRepository(ctx),
    ...createAuditRepository(ctx),
  };
}

export const defaultStore = createStore();
