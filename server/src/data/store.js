import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { isDbConnected } from '../config/db.js';
import { env } from '../config/env.js';
import { AuditLogModel, RoleModel, StateSnapshotModel, UserModel } from '../models/index.js';
import { buildSeedData } from './seedData.js';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function migrateLegacyImageSettings(settings) {
  if (!settings || settings.crestUrl !== '/images/association-crest.png') {
    return settings;
  }
  return { ...settings, crestUrl: '/images/association-crest.webp' };
}

export function createStore(options = {}) {
  const memoryOnly = Boolean(options.memoryOnly);
  const dataFile = options.dataFile || env.dataFile;
  let state = null;
  let initPromise = null;

  async function persistSnapshot() {
    if (isDbConnected()) {
      await StateSnapshotModel.findOneAndUpdate(
        { key: 'district-angul' },
        {
          key: 'district-angul',
          payload: {
            settings: state.settings,
            singletons: state.singletons,
            collections: state.collections,
          },
        },
        { upsert: true, new: true },
      );
      return;
    }

    if (memoryOnly) return;
    await fs.mkdir(path.dirname(dataFile), { recursive: true });
    await fs.writeFile(dataFile, JSON.stringify(state, null, 2), 'utf8');
  }

  async function init() {
    if (state) return state;
    if (initPromise) return initPromise;

    initPromise = (async () => {
      const seed = buildSeedData(options);

      if (isDbConnected()) {
        const [dbRoles, dbUsers, snapshot, dbAudits] = await Promise.all([
          RoleModel.find({}).lean(),
          UserModel.find({}).lean(),
          StateSnapshotModel.findOne({ key: 'district-angul' }).lean(),
          AuditLogModel.find({}).sort({ timestamp: -1 }).limit(500).lean(),
        ]);

        if (dbRoles.length === 0) {
          await RoleModel.insertMany(seed.roles);
        }
        if (dbUsers.length === 0) {
          await UserModel.insertMany(seed.users);
        }
        if (!snapshot) {
          await StateSnapshotModel.create({
            key: 'district-angul',
            payload: {
              settings: seed.settings,
              singletons: seed.singletons,
              collections: seed.collections,
            },
          });
        }

        state = {
          settings: migrateLegacyImageSettings(snapshot ? snapshot.payload.settings : seed.settings),
          singletons: snapshot ? snapshot.payload.singletons : seed.singletons,
          collections: snapshot ? snapshot.payload.collections : seed.collections,
          roles: dbRoles.length > 0 ? dbRoles.map(({ _id, __v, ...r }) => r) : seed.roles,
          users: dbUsers.length > 0 ? dbUsers.map(({ _id, __v, ...u }) => u) : seed.users,
          sessions: {},
          auditLogs: (dbAudits || []).map(({ _id, __v, ...a }) => a),
        };
        return state;
      }

      if (!memoryOnly) {
        try {
          const raw = await fs.readFile(dataFile, 'utf8');
          const parsed = JSON.parse(raw);
          state = {
            ...seed,
            ...parsed,
            settings: migrateLegacyImageSettings({ ...seed.settings, ...(parsed.settings || {}) }),
            singletons: { ...seed.singletons, ...(parsed.singletons || {}) },
            collections: { ...seed.collections, ...(parsed.collections || {}) },
            roles: Array.isArray(parsed.roles) && parsed.roles.length ? parsed.roles : seed.roles,
            users: Array.isArray(parsed.users) && parsed.users.length ? parsed.users : seed.users,
            sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
            auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
          };
          return state;
        } catch {
          // Initialize fresh local repository file from seed
        }
      }

      state = seed;
      await persistSnapshot();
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
    const role = state.roles.find((r) => r.id === user.roleId);
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      roleId: user.roleId,
      roleName: role ? role.name : 'Unassigned',
      permissions: role ? [...role.permissions] : [],
      isActive: Boolean(user.isActive),
      passwordChangedAt: user.passwordChangedAt || '',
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

      return {
        settings: clone(state.settings),
        singletons: clone(state.singletons),
        collections: {
          homeButtons: visible(state.collections.homeButtons).sort((a, b) => (a.order || 0) - (b.order || 0)),
          historyMilestones: visible(state.collections.historyMilestones).sort((a, b) => (a.order || 0) - (b.order || 0)),
          leadershipMembers: visible(state.collections.leadershipMembers).sort((a, b) => (a.order || 0) - (b.order || 0)),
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
          dojos: visible(state.collections.dojos),
          coaches: visible(state.collections.coaches),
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
      await persistSnapshot();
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
      await persistSnapshot();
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
      await persistSnapshot();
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
      await persistSnapshot();
      return { before, after: clone(list[idx]) };
    },

    async deleteCollectionItem(name, id) {
      await init();
      const list = state.collections[name];
      if (!Array.isArray(list)) return null;
      const idx = list.findIndex((item) => item.id === id);
      if (idx === -1) return null;
      const [removed] = list.splice(idx, 1);
      await persistSnapshot();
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

    async createUser({ name, email, roleId, passwordHash }) {
      await init();
      const normalized = String(email).trim().toLowerCase();
      if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
        const err = new Error('A user with this email already exists.');
        err.status = 409;
        throw err;
      }
      const user = {
        id: `user-${crypto.randomBytes(4).toString('hex')}`,
        name: String(name).trim(),
        email: normalized,
        roleId,
        passwordHash,
        isActive: true,
        passwordChangedAt: new Date(0).toISOString(),
      };
      state.users.push(user);
      if (isDbConnected()) {
        await UserModel.create(user);
      } else {
        await persistSnapshot();
      }
      return sanitizeUser(user);
    },

    async updateUser(id, patch) {
      await init();
      const idx = state.users.findIndex((u) => u.id === id);
      if (idx === -1) return null;
      const before = sanitizeUser(state.users[idx]);
      state.users[idx] = {
        ...state.users[idx],
        ...patch,
        id,
      };
      if (isDbConnected()) {
        await UserModel.findOneAndUpdate({ id }, state.users[idx]);
      } else {
        await persistSnapshot();
      }
      return { before, after: sanitizeUser(state.users[idx]) };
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
      if (isDbConnected()) {
        await RoleModel.create(role);
      } else {
        await persistSnapshot();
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
      if (isDbConnected()) {
        await RoleModel.findOneAndUpdate({ id }, state.roles[idx]);
      } else {
        await persistSnapshot();
      }
      return { before, after: clone(state.roles[idx]) };
    },

    async saveSession(sid, sessionData) {
      await init();
      if (!state.sessions) state.sessions = {};
      state.sessions[sid] = sessionData;
      if (!memoryOnly && !isDbConnected()) {
        await persistSnapshot();
      }
    },

    async getSession(sid) {
      await init();
      return state.sessions?.[sid] ? clone(state.sessions[sid]) : null;
    },

    async deleteSession(sid) {
      await init();
      if (state.sessions?.[sid]) {
        delete state.sessions[sid];
        if (!memoryOnly && !isDbConnected()) {
          await persistSnapshot();
        }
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
      if (changed && !memoryOnly && !isDbConnected()) {
        await persistSnapshot();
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

      if (isDbConnected()) {
        await AuditLogModel.create(entry);
        await AuditLogModel.deleteMany({ timestamp: { $lt: cutoffIso } });
      } else {
        await persistSnapshot();
      }
      return clone(entry);
    },

    async queryAuditLogs({ actor, action, from, to, limit = 100 } = {}) {
      await init();
      const cappedLimit = Math.min(Math.max(1, Number(limit) || 100), 500);

      if (isDbConnected()) {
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
        const rows = await AuditLogModel.find(filter)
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
