import crypto from 'node:crypto';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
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
    ...(doc.data || {}),
    id: doc.itemId,
    isVisible: doc.isVisible !== false,
  };
}

export function createContentRepository(ctx) {
  async function persistSiteSection(key, data) {
    if (ctx.isDbConnected()) {
      await ctx.models.SiteSectionModel.findOneAndUpdate(
        { key },
        { key, data: clone(data) },
        { upsert: true, new: true },
      );
      return;
    }
    await ctx.persistFile();
  }

  return {
    async getPublicBootstrap() {
      const state = await ctx.getState();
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
      const state = await ctx.getState();
      return clone(state.settings);
    },

    async updateSettings(patch) {
      const state = await ctx.getState();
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
      const state = await ctx.getState();
      return state.singletons[key] ? clone(state.singletons[key]) : null;
    },

    async updateSingleton(key, patch) {
      const state = await ctx.getState();
      if (!state.singletons[key]) return null;
      const before = clone(state.singletons[key]);
      state.singletons[key] = { ...state.singletons[key], ...patch };
      await persistSiteSection(key, state.singletons[key]);
      return { before, after: clone(state.singletons[key]) };
    },

    async listCollection(name) {
      const state = await ctx.getState();
      if (!Array.isArray(state.collections[name])) return null;
      return clone(state.collections[name]);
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
      list.unshift(item);
      if (ctx.isDbConnected()) {
        await ctx.models.ContentItemModel.create(toContentItemDoc(name, item));
      } else {
        await ctx.persistFile();
      }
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
      list[idx] = next;
      if (ctx.isDbConnected()) {
        const doc = toContentItemDoc(name, next);
        await ctx.models.ContentItemModel.findOneAndUpdate(
          { section: name, itemId: id },
          { data: doc.data, isVisible: doc.isVisible, order: doc.order },
          { new: true },
        );
      } else {
        await ctx.persistFile();
      }
      return { before, after: clone(list[idx]) };
    },

    async deleteCollectionItem(name, id) {
      const state = await ctx.getState();
      const list = state.collections[name];
      if (!Array.isArray(list)) return null;
      const idx = list.findIndex((item) => item.id === id);
      if (idx === -1) return null;
      const [removed] = list.splice(idx, 1);
      if (ctx.isDbConnected()) {
        await ctx.models.ContentItemModel.deleteOne({ section: name, itemId: id });
      } else {
        await ctx.persistFile();
      }
      return clone(removed);
    },
  };
}
