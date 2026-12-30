import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { isDbConnected } from '../config/db.js';
import { env } from '../config/env.js';
import { ALL_PERMISSIONS } from '../config/permissions.js';
import {
  AuditLogModel,
  ContentItemModel,
  RoleModel,
  SiteSectionModel,
  UserModel,
} from '../models/index.js';
import { buildSeedData } from './seedData.js';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizeUserRecord(user) {
  if (!user) return user;
  const rawRoleIds =
    Array.isArray(user.roleIds) && user.roleIds.length > 0
      ? user.roleIds
      : user.roleId
        ? [user.roleId]
        : [];
  const roleIds = [...new Set(rawRoleIds.filter(Boolean))];
  return {
    ...user,
    roleIds,
    roleId: roleIds[0] || '',
  };
}

function migrateLegacyRoles(roles = []) {
  const validSet = new Set(ALL_PERMISSIONS);
  return roles.map((role) => {
    if (role.id === 'role-platform-admin') {
      return { ...role, permissions: [...ALL_PERMISSIONS] };
    }
    const expanded = [];
    for (const perm of role.permissions || []) {
      if (perm === 'users.manage') {
        expanded.push('users.view', 'users.create', 'users.edit', 'users.hide', 'users.delete');
      } else if (perm === 'roles.manage') {
        expanded.push('roles.view', 'roles.create', 'roles.edit', 'roles.delete');
      } else {
        expanded.push(perm);
      }
      if (perm === 'navbar.edit') {
        expanded.push('navbar.view');
      }
      if (perm === 'look.edit') {
        expanded.push('look.view');
      }
      if (perm === 'settings.edit') {
        expanded.push('settings.view');
      }
    }
    return {
      ...role,
      permissions: [...new Set(expanded.filter((p) => validSet.has(p)))],
    };
  });
}

function migrateLegacyImageSettings(settings, defaultSettings = {}) {
  if (!settings) return defaultSettings;
  const next = {
    faviconUrl: defaultSettings.faviconUrl || '/images/favicon.png',
    fontFamily: defaultSettings.fontFamily || 'Poppins',
    ...settings,
  };
  if (!next.crestUrl || next.crestUrl === '/images/association-crest.png') {
    next.crestUrl = '/images/association-crest.webp';
  }
  return next;
}

function toContentItemDoc(section, item, createdAt) {
  const { id, isVisible, ...rest } = item || {};
  return {
    section,
    itemId: String(id),
    data: clone(rest),
    isVisible: isVisible !== false,
    order: Number(rest.order ?? 0),
    ...(createdAt ? { createdAt } : {}),
  };
}

function fromContentItemDoc(doc) {
  return {
    ...(doc.data || {}),
    id: doc.itemId,
    isVisible: doc.isVisible !== false,
  };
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
    ...(options.models || {}),
  };

  let state = null;
  let initPromise = null;

  async function persistFile() {
    if (checkDb() || memoryOnly) return;
    await fs.mkdir(path.dirname(dataFile), { recursive: true });
    await fs.writeFile(dataFile, JSON.stringify(state, null, 2), 'utf8');
  }

  async function persistSiteSection(key, data) {
    if (checkDb()) {
      await models.SiteSectionModel.findOneAndUpdate(
        { key },
        { key, data: clone(data) },
        { upsert: true, new: true },
      );
      return;
    }
    await persistFile();
  }

  async function init() {
    if (state) return state;
    if (initPromise) return initPromise;

    initPromise = (async () => {
      const nodeEnv = options.nodeEnv !== undefined ? options.nodeEnv : env.nodeEnv;
      const isProd = nodeEnv === 'production';
      const seed = buildSeedData(options);

      if (checkDb()) {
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
        if (isProd) {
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

      if (!memoryOnly) {
        try {
          const raw = await fs.readFile(dataFile, 'utf8');
          const parsed = JSON.parse(raw);
          let users = Array.isArray(parsed.users) && parsed.users.length ? parsed.users : seed.users;
          let shouldPersist = !Array.isArray(parsed.users) || parsed.users.length === 0;

          if (isProd) {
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
              { ...seed.settings, ...(parsed.settings || {}) },
              seed.settings,
            ),
            singletons: { ...seed.singletons, ...(parsed.singletons || {}) },
            collections: { ...seed.collections, ...(parsed.collections || {}) },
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

  function sanitizeUser(user) {
    if (!user) return null;
    const normalized = normalizeUserRecord(user);
    const assignedRoles = normalized.roleIds
      .map((rid) => state.roles.find((r) => r.id === rid))
      .filter(Boolean);
    const combinedPermissions = [
      ...new Set(assignedRoles.flatMap((role) => role.permissions || [])),
    ];
    return {
      id: normalized.id,
      name: normalized.name,
      email: normalized.email,
      roleId: assignedRoles[0]?.id || '',
      roleIds: assignedRoles.map((r) => r.id),
      roles: assignedRoles.map((r) => ({ id: r.id, name: r.name })),
      roleName: assignedRoles.length > 0 ? assignedRoles.map((r) => r.name).join(', ') : 'Unassigned',
      isPlatformAdmin:
        normalized.id === 'user-platform-admin' ||
        assignedRoles.some((r) => r.id === 'role-platform-admin'),
      permissions: combinedPermissions,
      isActive: Boolean(normalized.isActive),
      passwordChangedAt: normalized.passwordChangedAt || '',
    };
  }

  return {
    init,

    async getPublicBootstrap() {
      await init();
      const visible = (arr = []) => arr.filter((item) => item.isVisible !== false);

      const archive = visible(state.collections.achievements);
      const medalsByLevel = ['International', 'National', 'State'].map((level) => {
        const rows = archive.filter((item) => item.level === level);
        return {
          level,
          gold: rows.reduce((sum, r) => sum + Number(r.gold || 0), 0),
          silver: rows.reduce((sum, r) => sum + Number(r.silver || 0), 0),
          bronze: rows.reduce((sum, r) => sum + Number(r.bronze || 0), 0),
        };
      });

      const photos = visible(state.collections.galleryPhotos);
      const videos = visible(state.collections.galleryVideos);
      const allMedia = [
        ...videos.map((v) => ({
          id: `all-${v.id}`,
          kind: 'video',
          title: v.title,
          image: v.thumbnail,
          duration: v.duration,
          videoUrl: v.videoUrl,
          description: v.description,
        })),
        ...photos.map((p) => ({
          id: `all-${p.id}`,
          kind: 'photo',
          title: p.title,
          image: p.image,
          alt: p.alt,
        })),
      ];

      const dojosList = visible(state.collections.dojos);
      const coachesList = visible(state.collections.coaches);

      const singletonsCopy = clone(state.singletons);
      if (dojosList.length > 0 || coachesList.length > 0 || archive.length > 0) {
        singletonsCopy.aboutHero = {
          ...singletonsCopy.aboutHero,
          stats: [
            { label: 'Affiliated Dojos', value: String(dojosList.length) },
            { label: 'Certified Coaches', value: String(coachesList.length) },
            { label: 'Championships Recorded', value: String(archive.length) },
          ],
        };
      }

      return {
        settings: clone(state.settings),
        singletons: singletonsCopy,
        collections: {
          homeButtons: visible(state.collections.homeButtons).sort(
            (a, b) => (a.order || 0) - (b.order || 0),
          ),
          historyMilestones: visible(state.collections.historyMilestones).sort(
            (a, b) => (a.order || 0) - (b.order || 0),
          ),
          leadershipMembers: visible(state.collections.leadershipMembers).sort(
            (a, b) => (a.order || 0) - (b.order || 0),
          ),
          testimonials: visible(state.collections.testimonials),
          affiliations: visible(state.collections.affiliations),
          announcements: visible(state.collections.announcements),
          mediaCoverage: visible(state.collections.mediaCoverage),
          events: visible(state.collections.events),
          galleryAlbums: visible(state.collections.galleryAlbums),
          galleryPhotos: photos,
          galleryVideos: videos,
          galleryAllMedia: allMedia,
          achievements: archive,
          medalsByLevel,
          dojos: dojosList,
          coaches: coachesList,
          whyTrainPillars: visible(state.collections.whyTrainPillars),
          faqs: visible(state.collections.faqs),
          enquiryOptions: visible(state.collections.enquiryOptions),
        },
      };
    },

    async getSettings() {
      await init();
      return clone(state.settings);
    },

    async updateSettings(patch) {
      await init();
      const before = clone(state.settings);
      state.settings = {
        ...state.settings,
        ...patch,
        sectionVisibility: {
          ...state.settings.sectionVisibility,
          ...(patch.sectionVisibility || {}),
        },
      };
      await persistSiteSection('settings', state.settings);
      return { before, after: clone(state.settings) };
    },

    async getSingleton(key) {
      await init();
      return state.singletons[key] ? clone(state.singletons[key]) : null;
    },

    async updateSingleton(key, patch) {
      await init();
      if (!state.singletons[key]) return null;
      const before = clone(state.singletons[key]);
      state.singletons[key] = { ...state.singletons[key], ...patch };
      await persistSiteSection(key, state.singletons[key]);
      return { before, after: clone(state.singletons[key]) };
    },

    async listCollection(name) {
      await init();
      if (!Array.isArray(state.collections[name])) return null;
      return clone(state.collections[name]);
    },

    async getCollectionItem(name, id) {
      await init();
      const list = state.collections[name];
      if (!Array.isArray(list)) return null;
      const found = list.find((item) => item.id === id);
      return found ? clone(found) : null;
    },

    async createCollectionItem(name, payload) {
      await init();
      const list = state.collections[name];
      if (!Array.isArray(list)) return null;
      const { id: _ignoredId, isVisible: _ignoredVis, ...safePayload } = payload || {};
      const item = {
        ...safePayload,
        id: `${name.slice(0, 4)}-${crypto.randomBytes(4).toString('hex')}`,
        isVisible: true,
      };
      list.unshift(item);
      if (checkDb()) {
        await models.ContentItemModel.create(toContentItemDoc(name, item));
      } else {
        await persistFile();
      }
      return clone(item);
    },

    async updateCollectionItem(name, id, patch, options = {}) {
      await init();
      const list = state.collections[name];
      if (!Array.isArray(list)) return null;
      const idx = list.findIndex((item) => item.id === id);
      if (idx === -1) return null;
      const before = clone(list[idx]);
      const { id: _ignoredId, isVisible: patchVis, ...safePatch } = patch || {};
      const next = { ...list[idx], ...safePatch, id };
      if (options.allowVisibilityChange && typeof patchVis === 'boolean') {
        next.isVisible = patchVis;
      }
      list[idx] = next;
      if (checkDb()) {
        const doc = toContentItemDoc(name, next);
        await models.ContentItemModel.findOneAndUpdate(
          { section: name, itemId: id },
          { data: doc.data, isVisible: doc.isVisible, order: doc.order },
          { new: true },
        );
      } else {
        await persistFile();
      }
      return { before, after: clone(list[idx]) };
    },

    async deleteCollectionItem(name, id) {
      await init();
      const list = state.collections[name];
      if (!Array.isArray(list)) return null;
      const idx = list.findIndex((item) => item.id === id);
      if (idx === -1) return null;
      const [removed] = list.splice(idx, 1);
      if (checkDb()) {
        await models.ContentItemModel.deleteOne({ section: name, itemId: id });
      } else {
        await persistFile();
      }
      return clone(removed);
    },

    async findUserByEmail(email) {
      await init();
      const normalized = String(email || '').trim().toLowerCase();
      const user = state.users.find((u) => u.email.toLowerCase() === normalized);
      return user ? clone(user) : null;
    },

    async findUserById(id) {
      await init();
      const user = state.users.find((u) => u.id === id);
      return user ? sanitizeUser(user) : null;
    },

    async findRawUserById(id) {
      await init();
      const user = state.users.find((u) => u.id === id);
      return user ? clone(normalizeUserRecord(user)) : null;
    },

    async findUserByResetTokenHash(tokenHash) {
      await init();
      const nowIso = new Date().toISOString();
      const user = state.users.find(
        (u) =>
          u.resetTokenHash &&
          u.resetTokenHash === tokenHash &&
          u.resetTokenExpiresAt &&
          u.resetTokenExpiresAt > nowIso,
      );
      return user ? clone(normalizeUserRecord(user)) : null;
    },

    async getUserWithPermissions(id) {
      await init();
      const user = state.users.find((u) => u.id === id);
      if (!user) return null;
      return sanitizeUser(user);
    },

    async listUsers() {
      await init();
      return state.users.map(sanitizeUser);
    },

    async createUser({ name, email, roleId, roleIds, passwordHash }) {
      await init();
      const normalized = String(email).trim().toLowerCase();
      if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
        const err = new Error('A user with this email already exists.');
        err.status = 409;
        throw err;
      }
      const nextRoleIds =
        Array.isArray(roleIds) && roleIds.length > 0
          ? [...new Set(roleIds.filter(Boolean))]
          : roleId
            ? [roleId]
            : [];
      const user = {
        id: `user-${crypto.randomBytes(4).toString('hex')}`,
        name: String(name).trim(),
        email: normalized,
        roleId: nextRoleIds[0] || '',
        roleIds: nextRoleIds,
        passwordHash,
        isActive: true,
        passwordChangedAt: new Date(0).toISOString(),
        failedLoginCount: 0,
        lockUntil: '',
        resetTokenHash: '',
        resetTokenExpiresAt: '',
      };
      state.users.push(user);
      if (checkDb()) {
        await models.UserModel.create(user);
      } else {
        await persistFile();
      }
      return sanitizeUser(user);
    },

    async updateUser(id, patch) {
      await init();
      const idx = state.users.findIndex((u) => u.id === id);
      if (idx === -1) return null;
      const before = sanitizeUser(state.users[idx]);
      const nextPatch = { ...patch };
      if (Array.isArray(patch?.roleIds)) {
        nextPatch.roleIds = [...new Set(patch.roleIds.filter(Boolean))];
        nextPatch.roleId = nextPatch.roleIds[0] || '';
      } else if (patch?.roleId !== undefined) {
        nextPatch.roleIds = patch.roleId ? [patch.roleId] : [];
      }
      state.users[idx] = normalizeUserRecord({
        ...state.users[idx],
        ...nextPatch,
        id,
      });
      if (checkDb()) {
        await models.UserModel.findOneAndUpdate({ id }, state.users[idx]);
      } else {
        await persistFile();
      }
      return { before, after: sanitizeUser(state.users[idx]) };
    },

    async deleteUser(id) {
      await init();
      const idx = state.users.findIndex((u) => u.id === id);
      if (idx === -1) return null;
      const removed = sanitizeUser(state.users[idx]);
      state.users.splice(idx, 1);
      if (checkDb()) {
        await models.UserModel.deleteOne({ id });
      } else {
        await persistFile();
      }
      return removed;
    },

    async listRoles() {
      await init();
      return clone(state.roles);
    },

    async getRoleById(id) {
      await init();
      const role = state.roles.find((r) => r.id === id);
      return role ? clone(role) : null;
    },

    async createRole({ name, description, permissions }) {
      await init();
      const trimmed = String(name).trim();
      if (state.roles.some((r) => r.name.toLowerCase() === trimmed.toLowerCase())) {
        const err = new Error('A role with this name already exists.');
        err.status = 409;
        throw err;
      }
      const role = {
        id: `role-${crypto.randomBytes(4).toString('hex')}`,
        name: trimmed,
        description: String(description || '').trim(),
        isSystem: false,
        permissions: [...new Set(permissions || [])],
      };
      state.roles.push(role);
      if (checkDb()) {
        await models.RoleModel.create(role);
      } else {
        await persistFile();
      }
      return clone(role);
    },

    async updateRole(id, patch) {
      await init();
      const idx = state.roles.findIndex((r) => r.id === id);
      if (idx === -1) return null;
      const before = clone(state.roles[idx]);
      state.roles[idx] = {
        ...state.roles[idx],
        name: patch.name !== undefined ? String(patch.name).trim() : state.roles[idx].name,
        description:
          patch.description !== undefined ? String(patch.description).trim() : state.roles[idx].description,
        permissions: Array.isArray(patch.permissions)
          ? [...new Set(patch.permissions)]
          : state.roles[idx].permissions,
      };
      if (checkDb()) {
        await models.RoleModel.findOneAndUpdate({ id }, state.roles[idx]);
      } else {
        await persistFile();
      }
      return { before, after: clone(state.roles[idx]) };
    },

    async deleteRole(id) {
      await init();
      const idx = state.roles.findIndex((r) => r.id === id);
      if (idx === -1) return null;
      const [removed] = state.roles.splice(idx, 1);

      let affectedUsers = 0;
      const updatedUserIds = [];
      state.users = state.users.map((u) => {
        const norm = normalizeUserRecord(u);
        if (!norm.roleIds.includes(id)) return norm;
        affectedUsers += 1;
        const nextRoleIds = norm.roleIds.filter((rid) => rid !== id);
        updatedUserIds.push({ id: norm.id, roleIds: nextRoleIds, roleId: nextRoleIds[0] || '' });
        return { ...norm, roleIds: nextRoleIds, roleId: nextRoleIds[0] || '' };
      });

      if (checkDb()) {
        await models.RoleModel.deleteOne({ id });
        for (const u of updatedUserIds) {
          await models.UserModel.findOneAndUpdate({ id: u.id }, { roleIds: u.roleIds, roleId: u.roleId });
        }
      } else {
        await persistFile();
      }
      return { role: clone(removed), affectedUsers };
    },

    async saveSession(sid, sessionData) {
      await init();
      if (!state.sessions) state.sessions = {};
      state.sessions[sid] = sessionData;
      await persistFile();
    },

    async getSession(sid) {
      await init();
      return state.sessions?.[sid] ? clone(state.sessions[sid]) : null;
    },

    async deleteSession(sid) {
      await init();
      if (state.sessions?.[sid]) {
        delete state.sessions[sid];
        await persistFile();
      }
    },

    async deleteUserSessions(userId) {
      await init();
      if (!state.sessions) return;
      let changed = false;
      for (const [sid, s] of Object.entries(state.sessions)) {
        if (s.userId === userId) {
          delete state.sessions[sid];
          changed = true;
        }
      }
      if (changed) {
        await persistFile();
      }
    },

    async appendAuditLog(entry) {
      await init();
      const retentionDays = Math.max(1, Number(state.settings?.auditRetentionDays || 365));
      const cutoffIso = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString();

      state.auditLogs.unshift(entry);
      state.auditLogs = state.auditLogs.filter((l) => l.timestamp >= cutoffIso);
      if (state.auditLogs.length > 5000) {
        state.auditLogs.length = 5000;
      }

      if (checkDb()) {
        await models.AuditLogModel.create(entry);
        await models.AuditLogModel.deleteMany({ timestamp: { $lt: cutoffIso } });
      } else {
        await persistFile();
      }
      return clone(entry);
    },

    async queryAuditLogs({ actor, action, from, to, limit = 100 } = {}) {
      await init();
      const cappedLimit = Math.min(Math.max(1, Number(limit) || 100), 500);

      if (checkDb()) {
        const filter = {};
        if (actor) {
          const rx = new RegExp(String(actor).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
          filter.$or = [{ actorEmail: rx }, { actorId: rx }];
        }
        if (action) {
          filter.action = new RegExp(String(action).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        }
        if (from || to) {
          filter.timestamp = {};
          if (from) filter.timestamp.$gte = from;
          if (to) filter.timestamp.$lte = `${to}T23:59:59.999Z`;
        }
        const rows = await models.AuditLogModel.find(filter)
          .sort({ timestamp: -1 })
          .limit(cappedLimit)
          .lean();
        return rows.map(({ _id, __v, ...rest }) => rest);
      }

      let logs = state.auditLogs;
      if (actor) {
        const q = String(actor).toLowerCase();
        logs = logs.filter(
          (l) =>
            (l.actorEmail || '').toLowerCase().includes(q) ||
            (l.actorId || '').toLowerCase().includes(q),
        );
      }
      if (action) {
        const q = String(action).toLowerCase();
        logs = logs.filter((l) => (l.action || '').toLowerCase().includes(q));
      }
      if (from) {
        logs = logs.filter((l) => l.timestamp >= from);
      }
      if (to) {
        logs = logs.filter((l) => l.timestamp <= `${to}T23:59:59.999Z`);
      }
      return clone(logs.slice(0, cappedLimit));
    },
  };
}

export const defaultStore = createStore();
