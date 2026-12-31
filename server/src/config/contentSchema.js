import { COLLECTION_SCHEMAS, EVENT_TYPES } from './collectionSchemas.js';
import { SINGLETON_SCHEMAS } from './singletonSchemas.js';

export { COLLECTION_SCHEMAS, EVENT_TYPES, SINGLETON_SCHEMAS };

export const SINGLETON_SCHEMA_MAP = Object.fromEntries(
  SINGLETON_SCHEMAS.map((s) => [s.key, s]),
);

export const COLLECTION_SCHEMA_MAP = Object.fromEntries(
  COLLECTION_SCHEMAS.map((c) => [c.name, c]),
);

export const COLLECTION_PREFIXES = Object.fromEntries(
  COLLECTION_SCHEMAS.map((c) => [c.name, c.prefix]),
);

function computeUploadPermissions() {
  const perms = new Set(['look.edit']);
  for (const s of SINGLETON_SCHEMAS) {
    if (s.fields.some((f) => f.type === 'upload')) {
      perms.add(s.editPerm);
    }
  }
  for (const c of COLLECTION_SCHEMAS) {
    if (c.fields.some((f) => f.type === 'upload')) {
      perms.add(`${c.prefix}.create`);
      perms.add(`${c.prefix}.edit`);
    }
  }
  return [...perms];
}

export const UPLOAD_PERMISSIONS = computeUploadPermissions();

export function getClientContentSchema() {
  return {
    singletons: SINGLETON_SCHEMAS,
    collections: COLLECTION_SCHEMAS,
    uploadPermissions: UPLOAD_PERMISSIONS,
  };
}
