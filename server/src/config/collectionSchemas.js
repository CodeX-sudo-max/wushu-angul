import { COMMUNITY_COLLECTION_SCHEMAS } from './collectionSchemasCommunity.js';
import { EVENT_TYPES, EVENTS_MEDIA_COLLECTION_SCHEMAS } from './collectionSchemasEventsMedia.js';
import { ORG_COLLECTION_SCHEMAS } from './collectionSchemasOrg.js';

export { EVENT_TYPES };

export const COLLECTION_SCHEMAS = [
  ...ORG_COLLECTION_SCHEMAS,
  ...EVENTS_MEDIA_COLLECTION_SCHEMAS,
  ...COMMUNITY_COLLECTION_SCHEMAS,
];
