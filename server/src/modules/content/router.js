import express from 'express';
import { requirePermission } from '../../middleware/permissions.js';
import {
  cleanString,
  isValidEmail,
  isValidHttpOrLocalUrl,
  isValidIsoDate,
  pickAllowedFields,
} from '../../middleware/validate.js';

const SINGLETON_CONFIG = {
  homeHero: {
    view: 'home.view',
    edit: 'home.edit',
    allowed: [
      'headingLine1',
      'headingLine2Prefix',
      'headingHighlight',
      'tagline',
      'description',
      'darkBgImage',
      'lightBgImage',
      'bgAlt',
    ],
    urlFields: ['darkBgImage', 'lightBgImage'],
  },
  aboutHero: {
    view: 'about.view',
    edit: 'about.edit',
    allowed: [
      'badge',
      'headingLine1',
      'headingLine2',
      'headingHighlightPrefix',
      'headingHighlight',
      'paragraph1',
      'paragraph2',
      'heroBgImage',
      'featurePhoto',
      'featureCaption',
      'featureAlt',
      'stats',
    ],
    urlFields: ['heroBgImage', 'featurePhoto'],
  },
  aboutCommunity: {
    view: 'about.view',
    edit: 'about.edit',
    allowed: ['caption', 'heading', 'paragraph1', 'paragraph2', 'image', 'imageAlt', 'pillars'],
    urlFields: ['image'],
  },
  achievementSpotlight: {
    view: 'spotlight.view',
    edit: 'spotlight.edit',
    allowed: [
      'sectionTag',
      'headline',
      'eventTitle',
      'eventDates',
      'venue',
      'organisedBy',
      'contingent',
      'goldCount',
      'silverCount',
      'bronzeCount',
      'medalists',
      'photo',
      'photoCaption',
      'photoAlt',
    ],
    urlFields: ['photo'],
  },
  contactDetails: {
    view: 'contact.view',
    edit: 'contact.edit',
    allowed: ['officeAddress', 'email', 'phone', 'district', 'officeHours', 'mapsLink', 'mapEmbedUrl'],
    urlFields: ['mapsLink', 'mapEmbedUrl'],
  },
  footer: {
    view: 'footer.view',
    edit: 'footer.edit',
    allowed: [
      'affiliationSubtitle',
      'copyrightLine',
      'recognitionLine',
      'facebookUrl',
      'xUrl',
      'instagramUrl',
      'youtubeUrl',
    ],
    urlFields: ['facebookUrl', 'xUrl', 'instagramUrl', 'youtubeUrl'],
  },
};

const COLLECTION_CONFIG = {
  homeButtons: {
    prefix: 'buttons',
    required: ['label', 'route'],
    allowed: ['label', 'route', 'variant', 'order'],
    enums: { variant: ['primary', 'secondary'] },
  },
  historyMilestones: {
    prefix: 'history',
    required: ['period', 'title', 'details'],
    allowed: ['period', 'title', 'subLabel', 'details', 'order'],
  },
  leadershipMembers: {
    prefix: 'members',
    required: ['name', 'designation', 'tier'],
    allowed: ['name', 'designation', 'tier', 'bio', 'photo', 'photoAlt', 'order'],
    urlFields: ['photo'],
    enums: { tier: ['Tier 1', 'Tier 2', 'Tier 3'] },
  },
  testimonials: {
    prefix: 'testimonials',
    required: ['quote', 'author', 'role'],
    allowed: ['quote', 'author', 'role', 'rating'],
  },
  affiliations: {
    prefix: 'affiliations',
    required: ['name'],
    allowed: ['name', 'logo', 'logoAlt', 'website'],
    urlFields: ['logo', 'website'],
  },
  announcements: {
    prefix: 'announcements',
    required: ['title', 'date'],
    allowed: ['title', 'date', 'description', 'circularUrl'],
    urlFields: ['circularUrl'],
    dateFields: ['date'],
  },
  mediaCoverage: {
    prefix: 'media',
    required: ['title', 'outlet'],
    allowed: ['title', 'mediaType', 'outlet', 'label', 'date', 'thumbnail', 'thumbnailAlt', 'externalUrl', 'actionLabel', 'isVideo'],
    urlFields: ['thumbnail', 'externalUrl'],
    enums: { mediaType: ['TV News', 'Newspaper', 'YouTube', 'Online'] },
  },
  events: {
    prefix: 'events',
    required: ['title', 'iso', 'venue'],
    allowed: ['title', 'type', 'iso', 'dateLabel', 'venue', 'time', 'description', 'image', 'imageAlt', 'featuredSpotlight', 'spotlightHighlights', 'subEvents'],
    urlFields: ['image'],
    dateFields: ['iso'],
    enums: { type: ['Tournament', 'Selection Trials', 'Seminars', 'Workshop', 'Other'] },
  },
  galleryAlbums: {
    prefix: 'gallery',
    required: ['title'],
    allowed: ['title', 'meta', 'shortMeta', 'description', 'coverImage', 'coverAlt'],
    urlFields: ['coverImage'],
  },
  galleryPhotos: {
    prefix: 'gallery',
    required: ['title', 'image'],
    allowed: ['title', 'image', 'alt', 'albumId'],
    urlFields: ['image'],
  },
  galleryVideos: {
    prefix: 'gallery',
    required: ['title', 'videoUrl'],
    allowed: ['title', 'videoUrl', 'duration', 'thumbnail', 'thumbnailAlt', 'description', 'albumId'],
    urlFields: ['videoUrl', 'thumbnail'],
  },
  achievements: {
    prefix: 'achievements',
    required: ['title', 'level', 'year'],
    allowed: ['title', 'level', 'year', 'gold', 'silver', 'bronze', 'summary', 'details'],
    enums: { level: ['International', 'National', 'State', 'School'] },
  },
  dojos: {
    prefix: 'dojos',
    required: ['name', 'locality', 'address'],
    allowed: ['name', 'slug', 'statusBadge', 'locality', 'localityLabel', 'address', 'disciplines', 'batches', 'contactNumber', 'mapsLink', 'image', 'imageAlt'],
    urlFields: ['mapsLink', 'image'],
  },
  coaches: {
    prefix: 'coaches',
    required: ['name', 'roleBadge'],
    allowed: ['name', 'roleBadge', 'centreName', 'credentials', 'experience', 'specialisation', 'achievements', 'photo', 'photoAlt'],
    urlFields: ['photo'],
  },
  whyTrainPillars: {
    prefix: 'pillars',
    required: ['title', 'description'],
    allowed: ['icon', 'title', 'description'],
  },
  faqs: {
    prefix: 'faqs',
    required: ['question', 'answer'],
    allowed: ['number', 'category', 'question', 'answer'],
    enums: { category: ['General', 'Training', 'Competitions'] },
  },
  enquiryOptions: {
    prefix: 'enquiries',
    required: ['label'],
    allowed: ['label', 'value'],
  },
};

function validateFields(payload, cfg, isCreate) {
  if (isCreate) {
    const missing = cfg.required.filter(
      (f) => payload[f] === undefined || payload[f] === null || String(payload[f]).trim() === '',
    );
    if (missing.length > 0) {
      return `Missing required field(s): ${missing.join(', ')}.`;
    }
  } else if (cfg.required) {
    for (const f of cfg.required) {
      if (Object.prototype.hasOwnProperty.call(payload, f) && String(payload[f] ?? '').trim() === '') {
        return `${f} cannot be empty.`;
      }
    }
  }

  for (const urlField of cfg.urlFields || []) {
    if (payload[urlField] !== undefined && !isValidHttpOrLocalUrl(payload[urlField])) {
      return `${urlField} must be a valid http(s) URL or local path.`;
    }
  }

  for (const dateField of cfg.dateFields || []) {
    if (payload[dateField] !== undefined && payload[dateField] !== '' && !isValidIsoDate(payload[dateField])) {
      return `${dateField} must use YYYY-MM-DD format.`;
    }
  }

  for (const [enumField, allowedValues] of Object.entries(cfg.enums || {})) {
    if (payload[enumField] !== undefined && payload[enumField] !== '' && !allowedValues.includes(payload[enumField])) {
      return `${enumField} must be one of: ${allowedValues.join(', ')}.`;
    }
  }

  return null;
}

export function createContentRouter({ store, auditService }) {
  const router = express.Router();

  router.get('/singletons/:key', (req, res, next) => {
    const cfg = SINGLETON_CONFIG[req.params.key];
    if (!cfg) return res.status(404).json({ error: 'Unknown content section.' });
    return requirePermission(cfg.view)(req, res, async () => {
      try {
        const data = await store.getSingleton(req.params.key);
        res.json({ data });
      } catch (err) {
        next(err);
      }
    });
  });

  router.put('/singletons/:key', (req, res, next) => {
    const cfg = SINGLETON_CONFIG[req.params.key];
    if (!cfg) return res.status(404).json({ error: 'Unknown content section.' });
    return requirePermission(cfg.edit)(req, res, async () => {
      try {
        if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
          return res.status(400).json({ error: 'Valid JSON payload is required.' });
        }
        const safePatch = pickAllowedFields(req.body, cfg.allowed);
        const validationError = validateFields(safePatch, cfg, false);
        if (validationError) {
          return res.status(400).json({ error: validationError });
        }
        if (req.params.key === 'contactDetails' && safePatch.email !== undefined && !isValidEmail(safePatch.email)) {
          return res.status(400).json({ error: 'Contact email must be a valid email address.' });
        }

        const updated = await store.updateSingleton(req.params.key, safePatch);
        await auditService.record({
          req,
          actor: req.user,
          action: `${req.params.key}.edit`,
          resourceType: req.params.key,
          resourceId: req.params.key,
          summary: `Updated ${req.params.key}`,
          before: updated.before,
          after: updated.after,
        });
        return res.json({ data: updated.after });
      } catch (err) {
        return next(err);
      }
    });
  });

  router.get('/:collection', (req, res, next) => {
    const cfg = COLLECTION_CONFIG[req.params.collection];
    if (!cfg) return res.status(404).json({ error: 'Unknown collection.' });
    return requirePermission(`${cfg.prefix}.view`)(req, res, async () => {
      try {
        const items = await store.listCollection(req.params.collection);
        res.json({ items });
      } catch (err) {
        next(err);
      }
    });
  });

  router.post('/:collection', (req, res, next) => {
    const cfg = COLLECTION_CONFIG[req.params.collection];
    if (!cfg) return res.status(404).json({ error: 'Unknown collection.' });
    return requirePermission(`${cfg.prefix}.create`)(req, res, async () => {
      try {
        const safeBody = pickAllowedFields(req.body, cfg.allowed);
        const validationError = validateFields(safeBody, cfg, true);
        if (validationError) {
          return res.status(400).json({ error: validationError });
        }
        if (safeBody.route) {
          safeBody.route = cleanString(safeBody.route, { maxLength: 60 }).replace(/^\/+/, '');
        }
        const created = await store.createCollectionItem(req.params.collection, safeBody);
        await auditService.record({
          req,
          actor: req.user,
          action: `${cfg.prefix}.create`,
          resourceType: req.params.collection,
          resourceId: created.id,
          summary: `Created item in ${req.params.collection}`,
          after: created,
        });
        return res.status(201).json({ item: created });
      } catch (err) {
        return next(err);
      }
    });
  });

  router.put('/:collection/:id', (req, res, next) => {
    const cfg = COLLECTION_CONFIG[req.params.collection];
    if (!cfg) return res.status(404).json({ error: 'Unknown collection.' });
    return requirePermission(`${cfg.prefix}.edit`)(req, res, async () => {
      try {
        const safePatch = pickAllowedFields(req.body, cfg.allowed);
        const validationError = validateFields(safePatch, cfg, false);
        if (validationError) {
          return res.status(400).json({ error: validationError });
        }
        const updated = await store.updateCollectionItem(req.params.collection, req.params.id, safePatch);
        if (!updated) return res.status(404).json({ error: 'Item not found.' });
        await auditService.record({
          req,
          actor: req.user,
          action: `${cfg.prefix}.edit`,
          resourceType: req.params.collection,
          resourceId: req.params.id,
          summary: `Updated item in ${req.params.collection}`,
          before: updated.before,
          after: updated.after,
        });
        return res.json({ item: updated.after });
      } catch (err) {
        return next(err);
      }
    });
  });

  router.patch('/:collection/:id/visibility', (req, res, next) => {
    const cfg = COLLECTION_CONFIG[req.params.collection];
    if (!cfg) return res.status(404).json({ error: 'Unknown collection.' });
    return requirePermission(`${cfg.prefix}.hide`)(req, res, async () => {
      try {
        const existing = await store.getCollectionItem(req.params.collection, req.params.id);
        if (!existing) return res.status(404).json({ error: 'Item not found.' });
        const nextVisibility =
          typeof req.body?.isVisible === 'boolean' ? req.body.isVisible : existing.isVisible === false;
        const updated = await store.updateCollectionItem(
          req.params.collection,
          req.params.id,
          { isVisible: nextVisibility },
          { allowVisibilityChange: true },
        );
        await auditService.record({
          req,
          actor: req.user,
          action: `${cfg.prefix}.hide`,
          resourceType: req.params.collection,
          resourceId: req.params.id,
          summary: `${nextVisibility ? 'Shown' : 'Hidden'} item in ${req.params.collection}`,
          before: updated.before,
          after: updated.after,
        });
        return res.json({ item: updated.after });
      } catch (err) {
        return next(err);
      }
    });
  });

  router.delete('/:collection/:id', (req, res, next) => {
    const cfg = COLLECTION_CONFIG[req.params.collection];
    if (!cfg) return res.status(404).json({ error: 'Unknown collection.' });
    return requirePermission(`${cfg.prefix}.delete`)(req, res, async () => {
      try {
        const removed = await store.deleteCollectionItem(req.params.collection, req.params.id);
        if (!removed) return res.status(404).json({ error: 'Item not found.' });
        await auditService.record({
          req,
          actor: req.user,
          action: `${cfg.prefix}.delete`,
          resourceType: req.params.collection,
          resourceId: req.params.id,
          summary: `Deleted item from ${req.params.collection}`,
          before: removed,
        });
        return res.json({ ok: true, id: req.params.id });
      } catch (err) {
        return next(err);
      }
    });
  });

  return router;
}
