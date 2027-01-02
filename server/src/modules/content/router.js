import express from 'express';
import { COLLECTION_SCHEMA_MAP, SINGLETON_SCHEMA_MAP } from '../../config/contentSchema.js';
import { requirePermission } from '../../middleware/permissions.js';
import {
  isValidEmail,
  isValidHttpOrLocalUrl,
  isValidIsoDate,
  pickAllowedFields,
} from '../../middleware/validate.js';

function isMissingRequiredValue(field, val) {
  if (val === undefined || val === null) return true;
  if (field.type === 'boolean') return typeof val !== 'boolean';
  if (field.type === 'list') return !Array.isArray(val) || val.length === 0;
  return String(val).trim() === '';
}

async function validateAndNormalizePayload(payload, schema, isCreate, { store } = {}) {
  const fields = schema.fields || [];

  if (isCreate) {
    const missing = fields
      .filter((f) => f.required && isMissingRequiredValue(f, payload[f.name]))
      .map((f) => f.name);
    if (missing.length > 0) {
      return `Missing required field(s): ${missing.join(', ')}.`;
    }
  } else {
    for (const f of fields) {
      if (
        f.required &&
        Object.prototype.hasOwnProperty.call(payload, f.name) &&
        isMissingRequiredValue(f, payload[f.name])
      ) {
        return `${f.label || f.name} cannot be empty.`;
      }
    }
  }

  for (const field of fields) {
    if (!Object.prototype.hasOwnProperty.call(payload, field.name)) continue;
    const raw = payload[field.name];

    if (field.type === 'boolean') {
      if (typeof raw !== 'boolean') {
        return `${field.label || field.name} must be a boolean.`;
      }
      continue;
    }

    if (field.type === 'number') {
      if (raw === '' || raw === null) {
        if (field.required) return `${field.label || field.name} is required.`;
        payload[field.name] = null;
        continue;
      }
      if (typeof raw === 'boolean' || (typeof raw === 'object' && raw !== null)) {
        return `${field.label || field.name} must be a valid number.`;
      }
      const num = Number(raw);
      if (!Number.isFinite(num)) {
        return `${field.label || field.name} must be a valid number.`;
      }
      if (field.min !== undefined && num < field.min) {
        return `${field.label || field.name} must be at least ${field.min}.`;
      }
      if (field.max !== undefined && num > field.max) {
        return `${field.label || field.name} must be at most ${field.max}.`;
      }
      payload[field.name] = num;
      continue;
    }

    if (field.type === 'list') {
      if (!Array.isArray(raw)) {
        return `${field.label || field.name} must be a list.`;
      }
      if (field.maxLength && raw.length > field.maxLength) {
        return `${field.label || field.name} allows at most ${field.maxLength} items.`;
      }
      if (field.itemType === 'string' || !(field.itemFields || []).length) {
        const itemMax = field.itemMaxLength || 300;
        const sanitizedStrings = [];
        for (const entry of raw) {
          if (typeof entry !== 'string') {
            return `Each entry in ${field.label || field.name} must be text.`;
          }
          const trimmedItem = entry.trim();
          if (!trimmedItem) {
            return `Entries in ${field.label || field.name} cannot be empty.`;
          }
          if (trimmedItem.length > itemMax) {
            return `Entries in ${field.label || field.name} must be ${itemMax} characters or fewer.`;
          }
          sanitizedStrings.push(trimmedItem);
        }
        payload[field.name] = sanitizedStrings;
        continue;
      }

      const itemFields = field.itemFields || [];
      const allowedSubKeys = new Set(itemFields.map((sf) => sf.name));
      const sanitizedList = [];
      for (const row of raw) {
        if (!row || typeof row !== 'object' || Array.isArray(row)) {
          return `Each item in ${field.label || field.name} must be an object.`;
        }
        for (const key of Object.keys(row)) {
          if (!allowedSubKeys.has(key)) {
            return `Unexpected field "${key}" in ${field.label || field.name}.`;
          }
        }
        const cleanRow = {};
        for (const sf of itemFields) {
          if (
            !Object.prototype.hasOwnProperty.call(row, sf.name) ||
            row[sf.name] === undefined ||
            row[sf.name] === null
          ) {
            if (sf.required) {
              return `${sf.label || sf.name} in ${field.label || field.name} is required.`;
            }
            continue;
          }
          const subRaw = row[sf.name];
          if (typeof subRaw !== 'string') {
            return `${sf.label || sf.name} in ${field.label || field.name} must be text.`;
          }
          const subTrimmed = subRaw.trim();
          if (sf.required && !subTrimmed) {
            return `${sf.label || sf.name} in ${field.label || field.name} cannot be empty.`;
          }
          if (sf.maxLength && subTrimmed.length > sf.maxLength) {
            return `${sf.label || sf.name} in ${field.label || field.name} exceeds maximum length of ${sf.maxLength} characters.`;
          }
          cleanRow[sf.name] = subTrimmed;
        }
        sanitizedList.push(cleanRow);
      }
      payload[field.name] = sanitizedList;
      continue;
    }

    // String-valued types: text, textarea, date, upload, select
    if (raw === null || raw === undefined) {
      payload[field.name] = '';
      continue;
    }
    if (typeof raw !== 'string') {
      return `${field.label || field.name} must be text.`;
    }
    const trimmed = raw.trim();
    if (field.maxLength && trimmed.length > field.maxLength) {
      return `${field.label || field.name} exceeds maximum length of ${field.maxLength} characters.`;
    }

    if (field.type === 'date' && trimmed !== '' && !isValidIsoDate(trimmed)) {
      return `${field.label || field.name} must use YYYY-MM-DD format.`;
    }
    if (field.type === 'select' && trimmed !== '') {
      if (field.optionsCollection) {
        const related = (await store?.listCollection(field.optionsCollection)) || [];
        if (!related.some((entry) => entry.id === trimmed)) {
          return `${field.label || field.name} must reference an existing album.`;
        }
      } else if (!(field.options || []).includes(trimmed)) {
        return `${field.label || field.name} must be one of: ${(field.options || []).join(', ')}.`;
      }
    }
    if (
      (field.type === 'upload' || field.format === 'url') &&
      trimmed !== '' &&
      !isValidHttpOrLocalUrl(trimmed)
    ) {
      return `${field.label || field.name} must be a valid http(s) URL or local path.`;
    }
    if (field.format === 'email' && trimmed !== '' && !isValidEmail(trimmed)) {
      return `${field.label || field.name} must be a valid email address.`;
    }

    payload[field.name] = trimmed;
  }

  return null;
}

export function requireSectionPermission(kind, action) {
  const isSingleton = kind === 'singleton';
  const schemaMap = isSingleton ? SINGLETON_SCHEMA_MAP : COLLECTION_SCHEMA_MAP;
  const paramName = isSingleton ? 'key' : 'collection';
  const notFoundMessage = isSingleton ? 'Unknown content section.' : 'Unknown collection.';

  return (req, res, next) => {
    const schema = schemaMap[req.params[paramName]];
    if (!schema) {
      return res.status(404).json({ error: notFoundMessage });
    }
    req.contentSchema = schema;
    const permissionKey = isSingleton ? schema[`${action}Perm`] : `${schema.prefix}.${action}`;
    return requirePermission(permissionKey)(req, res, next);
  };
}

export function createContentRouter({ store, auditService }) {
  const router = express.Router();

  router.get(
    '/singletons/:key',
    requireSectionPermission('singleton', 'view'),
    async (req, res) => {
      const data = await store.getSingleton(req.params.key);
      res.json({ data });
    },
  );

  router.put(
    '/singletons/:key',
    requireSectionPermission('singleton', 'edit'),
    async (req, res) => {
      const schema = req.contentSchema;
      if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
        return res.status(400).json({ error: 'Valid JSON payload is required.' });
      }
      const allowed = schema.fields.map((f) => f.name);
      const safePatch = pickAllowedFields(req.body, allowed);
      const validationError = await validateAndNormalizePayload(safePatch, schema, false, {
        store,
      });
      if (validationError) {
        return res.status(400).json({ error: validationError });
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
    },
  );

  router.get('/:collection', requireSectionPermission('collection', 'view'), async (req, res) => {
    const items = await store.listCollection(req.params.collection);
    res.json({ items });
  });

  router.post(
    '/:collection',
    requireSectionPermission('collection', 'create'),
    async (req, res) => {
      const schema = req.contentSchema;
      if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
        return res.status(400).json({ error: 'Valid JSON payload is required.' });
      }
      const allowed = schema.fields.map((f) => f.name);
      const safeBody = pickAllowedFields(req.body, allowed);
      const validationError = await validateAndNormalizePayload(safeBody, schema, true, { store });
      if (validationError) {
        return res.status(400).json({ error: validationError });
      }
      if (safeBody.route) {
        safeBody.route = safeBody.route.replace(/^\/+/, '');
      }
      const created = await store.createCollectionItem(req.params.collection, safeBody);
      await auditService.record({
        req,
        actor: req.user,
        action: `${schema.prefix}.create`,
        resourceType: req.params.collection,
        resourceId: created.id,
        summary: `Created item in ${req.params.collection}`,
        after: created,
      });
      return res.status(201).json({ item: created });
    },
  );

  router.put(
    '/:collection/:id',
    requireSectionPermission('collection', 'edit'),
    async (req, res) => {
      const schema = req.contentSchema;
      if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
        return res.status(400).json({ error: 'Valid JSON payload is required.' });
      }
      const allowed = schema.fields.map((f) => f.name);
      const safePatch = pickAllowedFields(req.body, allowed);
      const validationError = await validateAndNormalizePayload(safePatch, schema, false, {
        store,
      });
      if (validationError) {
        return res.status(400).json({ error: validationError });
      }
      if (safePatch.route) {
        safePatch.route = safePatch.route.replace(/^\/+/, '');
      }
      const updated = await store.updateCollectionItem(
        req.params.collection,
        req.params.id,
        safePatch,
      );
      if (!updated) return res.status(404).json({ error: 'Item not found.' });
      await auditService.record({
        req,
        actor: req.user,
        action: `${schema.prefix}.edit`,
        resourceType: req.params.collection,
        resourceId: req.params.id,
        summary: `Updated item in ${req.params.collection}`,
        before: updated.before,
        after: updated.after,
      });
      return res.json({ item: updated.after });
    },
  );

  router.patch(
    '/:collection/:id/visibility',
    requireSectionPermission('collection', 'hide'),
    async (req, res) => {
      const schema = req.contentSchema;
      const existing = await store.getCollectionItem(req.params.collection, req.params.id);
      if (!existing) return res.status(404).json({ error: 'Item not found.' });
      const nextVisibility =
        typeof req.body?.isVisible === 'boolean'
          ? req.body.isVisible
          : existing.isVisible === false;
      const updated = await store.updateCollectionItem(
        req.params.collection,
        req.params.id,
        { isVisible: nextVisibility },
        { allowVisibilityChange: true },
      );
      await auditService.record({
        req,
        actor: req.user,
        action: `${schema.prefix}.hide`,
        resourceType: req.params.collection,
        resourceId: req.params.id,
        summary: `${nextVisibility ? 'Shown' : 'Hidden'} item in ${req.params.collection}`,
        before: updated.before,
        after: updated.after,
      });
      return res.json({ item: updated.after });
    },
  );

  router.delete(
    '/:collection/:id',
    requireSectionPermission('collection', 'delete'),
    async (req, res) => {
      const schema = req.contentSchema;
      const removed = await store.deleteCollectionItem(req.params.collection, req.params.id);
      if (!removed) return res.status(404).json({ error: 'Item not found.' });
      await auditService.record({
        req,
        actor: req.user,
        action: `${schema.prefix}.delete`,
        resourceType: req.params.collection,
        resourceId: req.params.id,
        summary: `Deleted item from ${req.params.collection}`,
        before: removed,
      });
      return res.json({ ok: true, id: req.params.id });
    },
  );

  return router;
}
