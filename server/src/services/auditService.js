import crypto from 'node:crypto';
import { defaultStore } from '../data/store.js';

const SENSITIVE_PATTERN = /(password|token|secret|cookie|apikey|api_key|database64|hash)/i;

function redact(value) {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map(redact);
  if (typeof value !== 'object') return value;

  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (SENSITIVE_PATTERN.test(k)) {
      out[k] = '[REDACTED]';
    } else {
      out[k] = redact(v);
    }
  }
  return out;
}

/**
 * Shared append-only audit service (SOP Phase 5d).
 * Every module writes through record(); no module logs in its own format.
 */
export function createAuditService(store = defaultStore) {
  return {
    async record({
      req,
      actor,
      action,
      resourceType,
      resourceId = '',
      summary = '',
      status = 'success',
      before = null,
      after = null,
    }) {
      const entry = {
        id: `aud-${crypto.randomBytes(6).toString('hex')}`,
        actorId: actor?.id || 'anonymous',
        actorEmail: actor?.email || 'anonymous',
        actorRole: actor?.roleName || 'Visitor',
        action,
        resourceType,
        resourceId: String(resourceId || ''),
        summary,
        status: status === 'failure' ? 'failure' : 'success',
        ip: req ? req.ip || req.socket?.remoteAddress || '' : '',
        userAgent: req ? String(req.headers?.['user-agent'] || '').slice(0, 160) : '',
        before: redact(before),
        after: redact(after),
        timestamp: new Date().toISOString(),
      };
      return store.appendAuditLog(entry);
    },

    async query(filters) {
      return store.queryAuditLogs(filters);
    },
  };
}
