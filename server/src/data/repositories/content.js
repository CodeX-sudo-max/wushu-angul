import crypto from 'node:crypto';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function parseIsoDateKey(value) {
  const raw = String(value || '').trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!match) return -Infinity;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return -Infinity;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return -Infinity;
  }
  return year * 10000 + month * 100 + day;
}

function parseYearKey(value) {
  if (value === undefined || value === null || value === '' || typeof value === 'boolean') {
    return -Infinity;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : -Infinity;
}

function sortDescendingByKey(items = [], getKey) {
  return [...items].sort((a, b) => {
    const keyA = getKey(a);
    const keyB = getKey(b);
    const validA = Number.isFinite(keyA);
    const validB = Number.isFinite(keyB);
    if (validA && validB) return keyB - keyA;
    if (validA) return -1;
    if (validB) return 1;
    return 0;
  });
}

export function sortCollectionItems(name, items = []) {
  if (!Array.isArray(items)) return [];
  if (name === 'announcements' || name === 'mediaCoverage') {
    return sortDescendingByKey(items, (item) => parseIsoDateKey(item?.date));
  }
  if (name === 'events') {
    return sortDescendingByKey(items, (item) => parseIsoDateKey(item?.iso));
  }
  if (name === 'achievements') {
    return sortDescendingByKey(items, (item) => parseYearKey(item?.year));
  }
  if (name === 'homeButtons' || name === 'historyMilestones' || name === 'leadershipMembers') {
    return [...items].sort((a, b) => (a.order || 0) - (b.order || 0));
  }
  return [...items];
}

export function migrateLegacyImageSettings(settings, defaultSettings = {}) {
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

export function toContentItemDoc(section, item, createdAt) {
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

export function fromContentItemDoc(doc) {
  return {
    ...doc.data,
    id: doc.itemId,
    isVisible: doc.isVisible !== false,
  };
}

export function createContentRepository(ctx) {
  function siteSectionWrite(key, nextData) {
    return () =>
      ctx.models.SiteSectionModel.findOneAndUpdate(
        { key },
        { key, data: clone(nextData) },
        { upsert: true, new: true },
      );
  }

  return {
    async getPublicBootstrap() {
      const state = await ctx.getState();
      const visible = (arr = []) => arr.filter((item) => item.isVisible !== false);

      const archive = sortCollectionItems('achievements', visible(state.collections.achievements));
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
          homeButtons: sortCollectionItems('homeButtons', visible(state.collections.homeButtons)),
          historyMilestones: sortCollectionItems(
            'historyMilestones',
            visible(state.collections.historyMilestones),
          ),
          leadershipMembers: sortCollectionItems(
            'leadershipMembers',
            visible(state.collections.leadershipMembers),
          ),
          testimonials: visible(state.collections.testimonials),
          affiliations: visible(state.collections.affiliations),
          announcements: sortCollectionItems(
            'announcements',
            visible(state.collections.announcements),
          ),
          mediaCoverage: sortCollectionItems(
            'mediaCoverage',
            visible(state.collections.mediaCoverage),
          ),
          events: sortCollectionItems('events', visible(state.collections.events)),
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
      const state = await ctx.getState();
      return clone(state.settings);
    },

    async updateSettings(patch) {
      const state = await ctx.getState();
      const before = clone(state.settings);
      const nextSettings = {
        ...state.settings,
        ...patch,
        sectionVisibility: {
          ...state.settings.sectionVisibility,
          ...patch.sectionVisibility,
        },
      };
      await ctx.persistChange(
        () => {
          state.settings = nextSettings;
        },
        siteSectionWrite('settings', nextSettings),
        () => {
          state.settings = before;
        },
      );
      return { before, after: clone(state.settings) };
    },

    async getSingleton(key) {
      const state = await ctx.getState();
      return state.singletons[key] ? clone(state.singletons[key]) : null;
    },

    async updateSingleton(key, patch) {
      const state = await ctx.getState();
      if (!state.singletons[key]) return null;
      const before = clone(state.singletons[key]);
      const nextSingleton = { ...state.singletons[key], ...patch };
      await ctx.persistChange(
        () => {
          state.singletons[key] = nextSingleton;
        },
        siteSectionWrite(key, nextSingleton),
        () => {
          state.singletons[key] = before;
        },
      );
      return { before, after: clone(state.singletons[key]) };
    },

    async listCollection(name) {
      const state = await ctx.getState();
      if (!Array.isArray(state.collections[name])) return null;
      return clone(sortCollectionItems(name, state.collections[name]));
    },

    async getCollectionItem(name, id) {
      const state = await ctx.getState();
      const list = state.collections[name];
      if (!Array.isArray(list)) return null;
      const found = list.find((item) => item.id === id);
      return found ? clone(found) : null;
    },

    async createCollectionItem(name, payload) {
      const state = await ctx.getState();
      const list = state.collections[name];
      if (!Array.isArray(list)) return null;
      const { id: _ignoredId, isVisible: _ignoredVis, ...safePayload } = payload || {};
      const item = {
        ...safePayload,
        id: `${name.slice(0, 4)}-${crypto.randomBytes(4).toString('hex')}`,
        isVisible: true,
      };
      await ctx.persistChange(
        () => {
          list.unshift(item);
        },
        () => ctx.models.ContentItemModel.create(toContentItemDoc(name, item)),
        () => {
          const i = list.indexOf(item);
          if (i !== -1) list.splice(i, 1);
        },
      );
      return clone(item);
    },

    async updateCollectionItem(name, id, patch, options = {}) {
      const state = await ctx.getState();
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
      const doc = toContentItemDoc(name, next);
      await ctx.persistChange(
        () => {
          list[idx] = next;
        },
        () =>
          ctx.models.ContentItemModel.findOneAndUpdate(
            { section: name, itemId: id },
            { data: doc.data, isVisible: doc.isVisible, order: doc.order },
            { new: true },
          ),
        () => {
          list[idx] = before;
        },
      );
      return { before, after: clone(list[idx]) };
    },

    async deleteCollectionItem(name, id) {
      const state = await ctx.getState();
      const list = state.collections[name];
      if (!Array.isArray(list)) return null;
      const idx = list.findIndex((item) => item.id === id);
      if (idx === -1) return null;
      const removed = clone(list[idx]);
      await ctx.persistChange(
        () => {
          list.splice(idx, 1);
        },
        () => ctx.models.ContentItemModel.deleteOne({ section: name, itemId: id }),
        () => {
          list.splice(idx, 0, removed);
        },
      );
      return clone(removed);
    },
  };
}
